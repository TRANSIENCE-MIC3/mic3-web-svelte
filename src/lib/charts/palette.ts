/**
 * Palette registry. `atlas` follows the design system tokens; `okabeIto` is the
 * colour-blind-safe option. A colour map (board colour sync, pinned colours) is laid
 * over the palette by series value, so the same scenario keeps its colour across charts.
 */
export const PALETTES = {
	atlas: {
		label: 'Atlas',
		colors: ['#00665c', '#8c4e80', '#9a5c22', '#365f9b', '#77702e', '#b53c35', '#4f8f84', '#6b6f9e']
	},
	okabeIto: {
		label: 'Okabe–Ito (colour-blind safe)',
		colors: ['#E69F00', '#56B4E9', '#009E73', '#F0E442', '#0072B2', '#D55E00', '#CC79A7', '#999999']
	},
	tableau10: {
		label: 'Tableau 10',
		colors: [
			'#4e79a7',
			'#f28e2c',
			'#e15759',
			'#76b7b2',
			'#59a14f',
			'#edc949',
			'#af7aa1',
			'#ff9da7',
			'#9c755f',
			'#bab0ab'
		]
	},
	cool: {
		label: 'Cool',
		colors: ['#67b7dc', '#6794dc', '#6771dc', '#8067dc', '#a367dc', '#c767dc', '#dc67ce', '#dc67ab']
	},
	warm: {
		label: 'Warm',
		colors: ['#f94144', '#f3722c', '#f8961e', '#f9c74f', '#90be6d', '#43aa8b', '#577590', '#277da1']
	}
} as const satisfies Record<string, { label: string; colors: readonly string[] }>;

export type PaletteId = keyof typeof PALETTES;
export const PALETTE_IDS = Object.keys(PALETTES) as PaletteId[];

/** Neutral for reference / aggregate series. */
export const NEUTRAL = '#687a76';

/** Colours aligned to `keys`, cycling; `colorMap` entries win. */
export function colorsFor(
	keys: readonly string[],
	palette: PaletteId = 'atlas',
	colorMap: Record<string, string> = {}
): Map<string, string> {
	const colors = PALETTES[palette]?.colors ?? PALETTES.atlas.colors;
	const out = new Map<string, string>();
	let i = 0;
	for (const k of keys) out.set(k, colorMap[k] ?? colors[i++ % colors.length]);
	return out;
}

/** Stroke patterns for the dash channel (first value solid). */
export const DASHES = ['', '6 4', '2 3', '10 4 2 4', '1 5'];

/** Sequential ramp for heatmaps (light → teal). */
export const SEQUENTIAL = [
	'#f1f7f4',
	'#cfe6dd',
	'#9fcfbf',
	'#63ad9b',
	'#2f8a7a',
	'#00665c',
	'#0b4b44'
];
