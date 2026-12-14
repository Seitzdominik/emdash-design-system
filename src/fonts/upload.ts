/**
 * Eigene Schriften: nur WOFF2. Geprüft werden Endung, MIME-Typ und die Signatur
 * „wOF2“ in den ersten vier Bytes. Die EmDash-Mediathek nimmt keine Font-Dateien an
 * (GLOBAL_UPLOAD_ALLOWLIST), daher speichert das Plugin sie selbst im R2-Bucket.
 */
import { z } from "zod";
import { FAMILY_RE } from "../engine/schema";

export const MAX_FONT_BYTES = 2 * 1024 * 1024;
export const FONT_KEY_PREFIX = "design-system/fonts/";

export const uploadMetaSchema = z.object({
	filename: z.string().max(200),
	family: z.string().trim().regex(FAMILY_RE, "Family name: letters, digits, spaces, hyphens (max. 60)"),
	weight: z.union([
		z.coerce.number().int().min(100).max(1000),
		z
			.string()
			.regex(/^\d{3,4}-\d{3,4}$/)
			.transform((s) => s.split("-").map(Number) as [number, number])
			.refine(([a, b]) => a >= 1 && b <= 1000 && a < b, "Invalid weight range"),
	]),
	style: z.enum(["normal", "italic"]),
	contentType: z.string().max(100).optional(),
});

export type UploadMeta = z.infer<typeof uploadMetaSchema>;

export function validateWoff2(meta: UploadMeta, bytes: Uint8Array): string | null {
	if (!/\.woff2$/i.test(meta.filename)) return "Only .woff2 files are allowed (convert .ttf/.otf/.woff first).";
	if (meta.contentType && !["font/woff2", "application/font-woff2", "application/octet-stream", ""].includes(meta.contentType)) {
		return `File type "${meta.contentType}" is not a WOFF2 font.`;
	}
	if (bytes.byteLength > MAX_FONT_BYTES) return "File is larger than 2 MB.";
	if (bytes.byteLength < 64) return "File is too small to be a font.";
	const sig = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
	if (sig !== "wOF2") return "The file is not a valid WOFF2 font (signature missing).";
	return null;
}

export const FONT_ID_RE = /^[a-z0-9]{12,32}$/;

export function newFontId(): string {
	return crypto.randomUUID().replace(/-/g, "").slice(0, 20);
}

export const fontUrl = (id: string) => `/_emdash/api/plugins/design-system/font?id=${id}`;
