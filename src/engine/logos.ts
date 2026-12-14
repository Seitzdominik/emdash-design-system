/**
 * Logo-Varianten. Das Hauptlogo bleibt in den EmDash-Einstellungen (Einstellungen › Logo). Das Design System
 * speichert nur Verweise auf vorhandene Mediendateien für dunkle Hintergründe und für Druck/Rechnung.
 * Läuft im Worker und im Admin-Browser.
 */
import { z } from "zod";

export const LOGO_VARIANTS = ["default", "dark", "print"] as const;
export type LogoVariant = (typeof LOGO_VARIANTS)[number];

/** Gleiche Form wie EmDash `MediaReference` ({ mediaId, alt? }) */
export const mediaRefSchema = z.object({
	mediaId: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/, "Invalid media ID"),
	alt: z.string().trim().max(300).optional(),
});
export type MediaRef = z.infer<typeof mediaRefSchema>;

export const logoSettingsSchema = z.object({
	dark: mediaRefSchema.nullable().default(null),
	print: mediaRefSchema.nullable().default(null),
});
export type LogoSettings = z.infer<typeof logoSettingsSchema>;

export const emptyLogos = (): LogoSettings => ({ dark: null, print: null });

export function parseLogos(input: unknown): LogoSettings {
	const r = logoSettingsSchema.safeParse(input ?? {});
	return r.success ? r.data : emptyLogos();
}

/** Welche gespeicherte Variante gilt? dark/print fallen auf das Hauptlogo zurück. */
export function pickLogoRef(
	variant: LogoVariant,
	main: MediaRef | null | undefined,
	logos: LogoSettings,
): { ref: MediaRef; variant: LogoVariant } | null {
	const own = variant === "default" ? null : logos[variant];
	if (own) return { ref: own, variant };
	return main?.mediaId ? { ref: main, variant: "default" } : null;
}

/** Nur Bilder sind als Logo sinnvoll (SVG, PNG, WebP, JPEG, AVIF). */
export const LOGO_MIME_RE = /^image\/(?:svg\+xml|png|webp|jpeg|avif|gif)$/;
