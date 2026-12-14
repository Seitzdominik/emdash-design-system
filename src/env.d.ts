/// <reference types="astro/client" />
// Nur für `npm run typecheck` (tsc) im Paket; im Projekt übernimmt astro check die .astro-Dateien.
declare module "*.astro" {
	const Component: (props: Record<string, unknown>) => unknown;
	export default Component;
}
declare module "*?raw" {
	const content: string;
	export default content;
}
declare module "*.woff2?url" {
	const url: string;
	export default url;
}
declare module "cloudflare:workers" {
	export const env: Record<string, unknown>;
}
