/** Kleiner Plugin-Kontext im Speicher für Tests der Routen. */
export function fakeCtx() {
	const kv = new Map<string, { value: unknown; revision: string }>();
	const settings = new Map<string, unknown>();
	const lines: string[] = [];
	let rev = 0;
	const clone = <T>(v: T): T => structuredClone(v);
	const log = (message: string, data?: unknown) => void lines.push(`${message} ${JSON.stringify(data ?? "")}`);
	const ctx = {
		input: undefined as unknown,
		request: new Request("https://example.com/", { method: "POST" }),
		user: { id: "u1", email: "admin@example.com", name: "Admin", role: 50, createdAt: "" },
		url: (path: string) => `https://example.com${path}`,
		log: { info: log, warn: log, error: log, debug: log },
		settings: { set: async (key: string, value: unknown) => void settings.set(key, value) },
		kv: {
			get: async (key: string) => clone(kv.get(key)?.value ?? null),
			getVersioned: async (key: string) => clone(kv.get(key) ?? null),
			set: async (key: string, value: unknown) => void kv.set(key, { value: clone(value), revision: String(++rev) }),
			delete: async (key: string) => kv.delete(key),
			compareAndSet: async (key: string, expected: string | null, value: unknown) => {
				if ((kv.get(key)?.revision ?? null) !== expected) return { applied: false };
				const revision = String(++rev);
				kv.set(key, { value: clone(value), revision });
				return { applied: true, revision };
			},
			compareAndDelete: async (key: string, expected: string) => ({ applied: kv.get(key)?.revision === expected && kv.delete(key) }),
		},
	};
	/** Alles, was die Website sieht (Vorschlag ausgenommen) */
	const live = () => JSON.stringify([[...kv].filter(([k]) => k !== "proposal"), [...settings]]);
	return { ctx, kv, lines, live };
}
