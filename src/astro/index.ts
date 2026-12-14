/**
 * Website-Einstieg `emdash-design-system/astro`.
 *
 * - <DesignSystemFonts />: ersetzt in Base.astro die beiden <Font>-Zeilen der Vorlage
 * - getDesignTokens() / getLogo(): wie in `emdash-design-system/server`, für Astro-Seiten (Anfrage-Kontext)
 */
export { default as DesignSystemFonts } from "./DesignSystemFonts.astro";
export { fontFaceCss, getLogo, getLogos, readDesignTokens as getDesignTokens } from "../server";
export type { DesignTokens, LogoAsset, LogoVariant } from "../server";
