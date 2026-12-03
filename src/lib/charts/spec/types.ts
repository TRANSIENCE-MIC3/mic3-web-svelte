import type { Dim } from '../frame/types.js';
import type { Transform } from '../transforms/transforms.js';
import type { InlineFormat } from '../adapters/adapters.js';
import type { PaletteId } from '../palette.js';

/**
 * Chart spec v2 (blueprint §7.4): versioned, with data, transforms, encoding and
 * presentation as separate sections. Editor UI state is never saved in it.
 */
export interface ChartSpec {
	version: 2;
	title: string;
	description?: string;
	source: Source;
	query: Query;
	transforms: Transform[];
	chart: {
		type: ChartTypeId;
		encoding: Encoding;
		options?: ChartOptions;
	};
	display: DisplayOptions;
	annotations?: Annotation[];
}

export type Source =
	| { kind: 'results'; study: string; workspace: string }
	| { kind: 'upload'; batchId: string }
	| { kind: 'inline'; format: InlineFormat; data: string }
	/** A named in-app dataset (the synthetic demo data, fixtures). */
	| { kind: 'dataset'; id: string };

export type Query = Partial<Record<Dim, string[]>> & {
	/** Applied as the first transform (a `yearRange`), never sent to an API. */
	years?: [number, number];
};

export type ChartTypeId =
	'line' | 'area' | 'column' | 'bar' | 'band' | 'scatter' | 'heatmap' | 'table';

export type Auto<T> = T | 'auto';

/**
 * `'auto'` is a *saved* value: the spec stores intent, not the detection result, so
 * reopening never overwrites a manual choice (finding A6) and a changed query can
 * re-detect (A11).
 */
export interface Encoding {
	x: Auto<'year' | Dim>;
	color: Auto<Dim | 'none'>;
	/** Second identity channel for lines. */
	dash?: Auto<Dim | 'none'>;
	/** Small multiples. */
	facet?: Auto<Dim | 'none'>;
	/** Stack bars / areas. */
	stack?: boolean;
	/** Which year a category axis shows (finding A5). */
	year?: number | 'latest' | 'first';
}

export interface ChartOptions {
	/** Bars: sort categories by value. */
	sort?: 'none' | 'asc' | 'desc';
	/** Stacked bars/areas as shares of 100 %. */
	normalize?: boolean;
	/** Scatter: the variables on each axis. */
	xVariable?: string;
	yVariable?: string;
	/** Line: show points. */
	points?: boolean;
}

export type HeightPreset = 'compact' | 'medium' | 'tall';

export interface DisplayOptions {
	height?: HeightPreset | number;
	/** false → no tooltip or hover. */
	interactive?: boolean;
	/** Extend (never clamp) the value axis to include zero. */
	yIncludeZero?: boolean;
	palette?: PaletteId;
	legend?: boolean;
	/** Value labels on bars. */
	labels?: boolean;
	/** Faint bridge across missing values in lines. */
	bridgeGaps?: boolean;
}

export type Annotation =
	| { type: 'yearLine'; year: number; label?: string }
	| { type: 'valueLine'; value: number; label?: string };

export const DISPLAY_DEFAULTS: Required<DisplayOptions> = {
	height: 'medium',
	interactive: true,
	yIncludeZero: true,
	palette: 'atlas',
	legend: true,
	labels: false,
	bridgeGaps: true
};

/** Precedence, last wins: defaults ← spec.display ← host override. */
export const resolveDisplay = (
	spec?: DisplayOptions,
	host?: DisplayOptions
): Required<DisplayOptions> => ({
	...DISPLAY_DEFAULTS,
	...strip(spec),
	...strip(host)
});

const strip = (o?: DisplayOptions) =>
	Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => v !== undefined));

export const HEIGHTS: Record<HeightPreset, number> = { compact: 240, medium: 340, tall: 460 };

export const heightOf = (h: HeightPreset | number) => (typeof h === 'number' ? h : HEIGHTS[h]);
