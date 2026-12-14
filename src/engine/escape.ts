/**
 * Letzte Verteidigungslinie vor der Ausgabe in <style>: Der Generator setzt nur selbst
 * formatierte Werte ein (Zahlen, Hex, Keywords, Variablennamen aus validierten Slugs).
 * Diese Prüfung stellt zusätzlich sicher, dass nichts aus dem <style> ausbrechen kann.
 */

// `@` kommt im Dev-Server vor (/node_modules/@fontsource-variable/…).
const ALLOWED_URL = /^\/[A-Za-z0-9_\-./?=&%@]+$/;

export class UnsafeCssError extends Error {}

export function assertSafeCss(css: string): string {
	// `<` (könnte </style> bilden), Backslash-Escapes und Kommentare kommen im Generator nie vor.
	if (/[<\\]|\/\*/.test(css)) {
		throw new UnsafeCssError("Invalid character in generated CSS");
	}
	if (/@import|expression\(|javascript:|behavior\s*:/i.test(css)) {
		throw new UnsafeCssError("Disallowed CSS statement");
	}
	for (const m of css.matchAll(/url\(([^)]*)\)/g)) {
		if (!ALLOWED_URL.test(m[1])) throw new UnsafeCssError(`Disallowed URL in CSS: ${JSON.stringify(m[1].slice(0, 200))}`);
	}
	let depth = 0;
	for (const ch of css) {
		if (ch === "{") depth++;
		else if (ch === "}" && --depth < 0) throw new UnsafeCssError("Unbalanced braces");
	}
	if (depth !== 0) throw new UnsafeCssError("Unbalanced braces");
	return css;
}

/** Zahl → kompakter CSS-Wert (keine Exponentialschreibweise, max. 4 Nachkommastellen). */
export function num(value: number): string {
	if (!Number.isFinite(value)) throw new UnsafeCssError("Invalid number");
	return String(Math.round(value * 10000) / 10000);
}
