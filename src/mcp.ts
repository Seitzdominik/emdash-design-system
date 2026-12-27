/**
 * KI-Werkzeuge (MCP, 0.3.0). Im MCP-Server heißen sie design-system__<name>, z. B. design-system__get.
 *
 * Stufen: Direkt = lesen, prüfen, einen Vorschlag speichern (wirkt nicht auf die Website). Mit Klick = übernehmen oder
 * verwerfen, nur im Admin. Nie = Schriften oder Logos hochladen, ändern, löschen und Einstellungen zurücksetzen.
 * Für die letzten beiden gibt es bewusst kein Werkzeug, und die Routen lehnen Tokens ab (token-guard.ts).
 */
import { z } from "zod";
import { changesSchema, NOTE_MAX } from "./engine/proposal";

const changes = changesSchema.describe("Nur die Werte, die sich ändern sollen. Alles andere bleibt, wie es ist.");

export const getInput = z.strictObject({});
export const checkInput = z.strictObject({ changes: changes.optional() });
export const proposeInput = z.strictObject({
	revision: z.string().max(200).nullable().describe("revision aus get (null, solange nichts gespeichert ist)"),
	changes,
	note: z.string().trim().min(1).max(NOTE_MAX).describe("Kurze Begründung für den Menschen, der im Admin entscheidet (reiner Text)"),
});

export const MCP_TOOLS = {
	get: {
		description:
			"Design der Website lesen: Farben, Rollen, Schriften, Größen, Abstände, Buttons, Links, Rundungen, verfügbare Schriften, Logos, einen offenen Vorschlag und die revision für propose.",
		route: "mcp/get",
		input: getInput,
		destructive: false,
	},
	check: {
		description:
			"Kontrast nach WCAG 2.2 AA prüfen (hell und dunkel). Ohne changes der aktuelle Stand, mit changes das Ergebnis eines Entwurfs samt Unterschieden. Speichert nichts.",
		route: "mcp/check",
		input: checkInput,
		destructive: false,
	},
	propose: {
		description:
			"Vorschlag für das Design speichern. Die Website ändert sich dadurch nicht: Ein Mensch übernimmt oder verwirft ihn im Admin. Es gibt höchstens einen Vorschlag, ein neuer ersetzt den bisherigen. Vorher mit check prüfen. Logos, eigene Schriftdateien, Variablennamen und das Löschen von Farben gehen nur im Admin. Bei CONFLICT get erneut lesen.",
		route: "mcp/propose",
		input: proposeInput,
		destructive: false,
	},
} as const;
