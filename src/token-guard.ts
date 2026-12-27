/**
 * Sperre für Routen, die die Website ändern: nur aus dem Admin im Browser (Cookie), nie mit Token.
 *
 * EmDash lässt ein Token mit dem Recht `admin` jede Plugin-Route aufrufen, auch ohne Werkzeug. Tokens kommen
 * ausschließlich über `Authorization: Bearer …` herein, der Admin schickt diesen Header nie. `Basic` bleibt erlaubt:
 * Damit meldet sich niemand bei EmDash an, und Browser schicken es bei passwortgeschützten Test-Adressen immer mit.
 */
import { PluginRouteError } from "emdash";

export function hasToken(request: Pick<Request, "headers">): boolean {
	const value = request.headers.get("authorization");
	return value !== null && !/^basic\s/i.test(value.trim());
}

export function adminOnly(request: Pick<Request, "headers">): void {
	if (hasToken(request)) {
		throw new PluginRouteError("ADMIN_ONLY", "Dieser Schritt geht nur im EmDash-Admin (Design System), nicht mit einem Token.", 403);
	}
}
