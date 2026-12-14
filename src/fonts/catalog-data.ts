/**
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
export const CATALOG: CatalogFont[] = [
	{
		"id": "inter",
		"label": "Inter",
		"family": "Inter Variable",
		"category": "sans",
		"weights": [
			100,
			900
		],
		"italic": true,
		"fallback": {
			"local": "Arial",
			"sizeAdjust": 107.12,
			"ascent": 90.44,
			"descent": 22.52,
			"lineGap": 0
		},
		"files": [
			{
				"style": "normal",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "normal",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			},
			{
				"style": "italic",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "italic",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			}
		]
	},
	{
		"id": "manrope",
		"label": "Manrope",
		"family": "Manrope Variable",
		"category": "sans",
		"weights": [
			200,
			800
		],
		"italic": false,
		"fallback": {
			"local": "Arial",
			"sizeAdjust": 103.19,
			"ascent": 103.31,
			"descent": 29.07,
			"lineGap": 0
		},
		"files": [
			{
				"style": "normal",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "normal",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			}
		]
	},
	{
		"id": "dm-sans",
		"label": "DM Sans",
		"family": "DM Sans Variable",
		"category": "sans",
		"weights": [
			100,
			1000
		],
		"italic": true,
		"fallback": {
			"local": "Arial",
			"sizeAdjust": 104.53,
			"ascent": 94.9,
			"descent": 29.66,
			"lineGap": 0
		},
		"files": [
			{
				"style": "normal",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "normal",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			},
			{
				"style": "italic",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "italic",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			}
		]
	},
	{
		"id": "plus-jakarta-sans",
		"label": "Plus Jakarta Sans",
		"family": "Plus Jakarta Sans Variable",
		"category": "sans",
		"weights": [
			200,
			800
		],
		"italic": true,
		"fallback": {
			"local": "Arial",
			"sizeAdjust": 104.98,
			"ascent": 98.88,
			"descent": 21.15,
			"lineGap": 0
		},
		"files": [
			{
				"style": "normal",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "normal",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			},
			{
				"style": "italic",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "italic",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			}
		]
	},
	{
		"id": "outfit",
		"label": "Outfit",
		"family": "Outfit Variable",
		"category": "sans",
		"weights": [
			100,
			900
		],
		"italic": false,
		"fallback": {
			"local": "Arial",
			"sizeAdjust": 99.82,
			"ascent": 100.18,
			"descent": 26.05,
			"lineGap": 0
		},
		"files": [
			{
				"style": "normal",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "normal",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			}
		]
	},
	{
		"id": "figtree",
		"label": "Figtree",
		"family": "Figtree Variable",
		"category": "sans",
		"weights": [
			300,
			900
		],
		"italic": true,
		"fallback": {
			"local": "Arial",
			"sizeAdjust": 100.72,
			"ascent": 94.32,
			"descent": 24.82,
			"lineGap": 0
		},
		"files": [
			{
				"style": "normal",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "normal",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			},
			{
				"style": "italic",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "italic",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			}
		]
	},
	{
		"id": "work-sans",
		"label": "Work Sans",
		"family": "Work Sans Variable",
		"category": "sans",
		"weights": [
			100,
			900
		],
		"italic": true,
		"fallback": {
			"local": "Arial",
			"sizeAdjust": 111.93,
			"ascent": 83.09,
			"descent": 21.71,
			"lineGap": 0
		},
		"files": [
			{
				"style": "normal",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "normal",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			},
			{
				"style": "italic",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "italic",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			}
		]
	},
	{
		"id": "ibm-plex-sans",
		"label": "IBM Plex Sans",
		"family": "IBM Plex Sans Variable",
		"category": "sans",
		"weights": [
			100,
			700
		],
		"italic": true,
		"fallback": {
			"local": "Arial",
			"sizeAdjust": 101.17,
			"ascent": 101.32,
			"descent": 27.18,
			"lineGap": 0
		},
		"files": [
			{
				"style": "normal",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "normal",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			},
			{
				"style": "italic",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "italic",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			}
		]
	},
	{
		"id": "source-sans-3",
		"label": "Source Sans 3",
		"family": "Source Sans 3 Variable",
		"category": "sans",
		"weights": [
			200,
			900
		],
		"italic": true,
		"fallback": {
			"local": "Arial",
			"sizeAdjust": 93.76,
			"ascent": 109.21,
			"descent": 42.66,
			"lineGap": 0
		},
		"files": [
			{
				"style": "normal",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "normal",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			},
			{
				"style": "italic",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "italic",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			}
		]
	},
	{
		"id": "space-grotesk",
		"label": "Space Grotesk",
		"family": "Space Grotesk Variable",
		"category": "sans",
		"weights": [
			300,
			700
		],
		"italic": false,
		"fallback": {
			"local": "Arial",
			"sizeAdjust": 109.69,
			"ascent": 89.71,
			"descent": 26.62,
			"lineGap": 0
		},
		"files": [
			{
				"style": "normal",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "normal",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			}
		]
	},
	{
		"id": "lora",
		"label": "Lora",
		"family": "Lora Variable",
		"category": "serif",
		"weights": [
			400,
			700
		],
		"italic": true,
		"fallback": {
			"local": "Times New Roman",
			"sizeAdjust": 115.2,
			"ascent": 87.33,
			"descent": 23.78,
			"lineGap": 0
		},
		"files": [
			{
				"style": "normal",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "normal",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			},
			{
				"style": "italic",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "italic",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			}
		]
	},
	{
		"id": "playfair-display",
		"label": "Playfair Display",
		"family": "Playfair Display Variable",
		"category": "serif",
		"weights": [
			400,
			900
		],
		"italic": true,
		"fallback": {
			"local": "Times New Roman",
			"sizeAdjust": 111.26,
			"ascent": 97.25,
			"descent": 22.56,
			"lineGap": 0
		},
		"files": [
			{
				"style": "normal",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "normal",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			},
			{
				"style": "italic",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "italic",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			}
		]
	},
	{
		"id": "fraunces",
		"label": "Fraunces",
		"family": "Fraunces Variable",
		"category": "serif",
		"weights": [
			100,
			900
		],
		"italic": true,
		"fallback": {
			"local": "Times New Roman",
			"sizeAdjust": 115.45,
			"ascent": 84.71,
			"descent": 22.09,
			"lineGap": 0
		},
		"files": [
			{
				"style": "normal",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "normal",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			},
			{
				"style": "italic",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "italic",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			}
		]
	},
	{
		"id": "source-serif-4",
		"label": "Source Serif 4",
		"family": "Source Serif 4 Variable",
		"category": "serif",
		"weights": [
			200,
			900
		],
		"italic": true,
		"fallback": {
			"local": "Times New Roman",
			"sizeAdjust": 117.91,
			"ascent": 87.87,
			"descent": 28.41,
			"lineGap": 0
		},
		"files": [
			{
				"style": "normal",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "normal",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			},
			{
				"style": "italic",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "italic",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			}
		]
	},
	{
		"id": "merriweather",
		"label": "Merriweather",
		"family": "Merriweather Variable",
		"category": "serif",
		"weights": [
			300,
			900
		],
		"italic": true,
		"fallback": {
			"local": "Times New Roman",
			"sizeAdjust": 119.38,
			"ascent": 82.42,
			"descent": 22.87,
			"lineGap": 0
		},
		"files": [
			{
				"style": "normal",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "normal",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			},
			{
				"style": "italic",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "italic",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			}
		]
	},
	{
		"id": "jetbrains-mono",
		"label": "JetBrains Mono",
		"family": "JetBrains Mono Variable",
		"category": "mono",
		"weights": [
			100,
			800
		],
		"italic": true,
		"fallback": {
			"local": "Courier New",
			"sizeAdjust": 99.98,
			"ascent": 102.02,
			"descent": 30,
			"lineGap": 0
		},
		"files": [
			{
				"style": "normal",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "normal",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			},
			{
				"style": "italic",
				"subset": "latinExt",
				"range": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
			},
			{
				"style": "italic",
				"subset": "latin",
				"range": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
			}
		]
	}
];
