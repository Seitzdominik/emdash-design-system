import { expect, it } from "vitest";
import LZ from "lz-string";
import { compressToUTF16, decompressFromUTF16 } from "../lz-string";
it("lz-string: gleiches Ergebnis wie das Original-Paket", () => {
	for (const s of ["", "a", "hello world hello world", JSON.stringify({ x: [1, 2, 3], ü: "äöü€😀", long: "abc".repeat(5000) })]) {
		expect(compressToUTF16(s)).toBe(LZ.compressToUTF16(s));
		expect(decompressFromUTF16(LZ.compressToUTF16(s))).toBe(s);
	}
});
