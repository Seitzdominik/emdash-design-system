/**
 * Erzeugt fonts/catalog-data.ts und fonts/catalog-assets.ts neu (kuratierter Schriftkatalog).
 *
 * Wann: nach Update/Hinzufügen eines @fontsource-variable/*-Pakets. Neue Schrift = Zeile im
 * Array `fonts` ergänzen + Paket in package.json aufnehmen.
 *
 * Aufruf (die Metrik-Bibliothek wird nur hier gebraucht, nicht im Projekt):
 *   mkdir -p /tmp/ds-gen && cd /tmp/ds-gen && npm init -y >/dev/null && npm i @capsizecss/metrics
 *   node <paket>/scripts/gen-catalog.mjs <paket>
 * (Das Arbeitsverzeichnis muss das mit @capsizecss/metrics sein; <paket> = Wurzel dieses Pakets
 * mit installierten node_modules.)
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(path.join(process.cwd(), "noop.js"));
const root = process.argv[2];
if (!root) { console.error("Aufruf: node gen-catalog.mjs <paketwurzel>"); process.exit(1); }
const fonts = [ // [Fontsource-ID, Anzeigename, capsize-Metrikname, Kategorie]
 ["inter","Inter","inter","sans"],["manrope","Manrope","manrope","sans"],["dm-sans","DM Sans","dmSans","sans"],
 ["plus-jakarta-sans","Plus Jakarta Sans","plusJakartaSans","sans"],["outfit","Outfit","outfit","sans"],
 ["figtree","Figtree","figtree","sans"],["work-sans","Work Sans","workSans","sans"],["ibm-plex-sans","IBM Plex Sans","iBMPlexSans","sans"],
 ["source-sans-3","Source Sans 3","sourceSans3","sans"],["space-grotesk","Space Grotesk","spaceGrotesk","sans"],
 ["lora","Lora","lora","serif"],["playfair-display","Playfair Display","playfairDisplay","serif"],["fraunces","Fraunces","fraunces","serif"],
 ["source-serif-4","Source Serif 4","sourceSerif4","serif"],["merriweather","Merriweather","merriweather","serif"],
 ["jetbrains-mono","JetBrains Mono","jetBrainsMono","mono"]];
const fb = { sans: require("@capsizecss/metrics/arial"), serif: require("@capsizecss/metrics/timesNewRoman"), mono: require("@capsizecss/metrics/courierNew") };
const fbName = { sans: "Arial", serif: "Times New Roman", mono: "Courier New" };
function blocks(file){ if(!fs.existsSync(file)) return []; const css=fs.readFileSync(file,"utf8");
 return [...css.matchAll(/@font-face\s*{([^}]*)}/g)].map(m=>{const b=m[1];return{family:/font-family:\s*'([^']+)'/.exec(b)[1],weight:/font-weight:\s*([^;]+);/.exec(b)[1].trim(),src:/url\(\.\/files\/([^)]+)\)/.exec(b)[1],range:/unicode-range:\s*([^;]+);/.exec(b)[1].trim()}}).filter(x=>/-latin-(ext-)?wght-/.test(x.src));}
const out=[]; const imports=[];
for (const [id,label,metricKey,cat] of fonts){
 const dir=path.join(root,"node_modules/@fontsource-variable",id);
 const normal=blocks(path.join(dir,"wght.css")), italic=blocks(path.join(dir,"wght-italic.css"));
 const m=require("@capsizecss/metrics/"+metricKey); const f=fb[cat];
 const sizeAdjust=(m.xWidthAvg/m.unitsPerEm)/(f.xWidthAvg/f.unitsPerEm);
 const r=v=>Math.round(v*10000)/100;
 const files={};
 for (const [style,list] of [["normal",normal],["italic",italic]]) for (const b of list){ const subset=b.src.includes("latin-ext")?"latinExt":"latin"; const key=`${id}/${style}/${subset}`; files[key]={style,subset,file:b.src,range:b.range}; imports.push([key,`@fontsource-variable/${id}/files/${b.src}`]); }
 const [wmin,wmax]=normal[0].weight.split(" ").map(Number);
 out.push({id,label,family:normal[0].family,category:cat,weights:[wmin,wmax??wmin],italic:italic.length>0,
  fallback:{local:fbName[cat],sizeAdjust:r(sizeAdjust),ascent:r(m.ascent/(m.unitsPerEm*sizeAdjust)),descent:r(Math.abs(m.descent)/(m.unitsPerEm*sizeAdjust)),lineGap:r(m.lineGap/(m.unitsPerEm*sizeAdjust))},
  files:Object.values(files).map(({style,subset,range})=>({style,subset,range}))});
}
const dst=path.join(root,"src/fonts");
fs.writeFileSync(path.join(dst,"catalog-data.ts"),`/**
 * Kuratierte Schriften (OFL, selbst gehostet über @fontsource-variable, nur WOFF2).
 * GENERIERT – Unicode-Ranges aus den Fontsource-CSS-Dateien, Fallback-Metriken
 * (size-adjust/ascent/descent gegen Arial / Times New Roman / Courier New) aus
 * @capsizecss/metrics. Nicht von Hand ändern; Neuerstellung: scripts/gen-catalog.mjs.
 */
export interface CatalogFontFile { style: "normal" | "italic"; subset: "latin" | "latinExt"; range: string }
export interface CatalogFont {
	id: string; label: string; family: string; category: "sans" | "serif" | "mono";
	weights: [number, number]; italic: boolean;
	fallback: { local: string; sizeAdjust: number; ascent: number; descent: number; lineGap: number };
	files: CatalogFontFile[];
}
export const CATALOG: CatalogFont[] = ${JSON.stringify(out,null,"\t")};
`);
fs.writeFileSync(path.join(dst,"catalog-assets.ts"),`/**
 * URLs der kuratierten WOFF2-Dateien. Vite legt sie beim Build als eigene Assets
 * unter /_astro/ ab (von der eigenen Domain, immutable gecacht). GENERIERT.
 */
${imports.map(([k,p],i)=>`import f${i} from "${p}?url";`).join("\n")}

/** Schlüssel: "<id>/<normal|italic>/<latin|latinExt>" */
export const CATALOG_ASSETS: Record<string, string> = {
${imports.map(([k],i)=>`\t"${k}": f${i},`).join("\n")}
};
`);
console.log(out.map(o=>`${o.id} ${o.weights} italic=${o.italic} files=${o.files.length} adj=${o.fallback.sizeAdjust}`).join("\n"));
