import type { FontAssets, UploadedFont } from "../engine/fonts";
import { CATALOG_ASSETS } from "./catalog-assets";
import { CATALOG } from "./catalog-data";

export { CATALOG };

export function fontAssets(uploads: UploadedFont[]): FontAssets {
	return { catalog: CATALOG, catalogUrls: CATALOG_ASSETS, uploads };
}
