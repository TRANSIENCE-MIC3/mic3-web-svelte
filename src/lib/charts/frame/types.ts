/**
 * The canonical data shape of the chart engine (blueprint §7.3).
 *
 * Every source becomes a tidy long table of `IamcPoint`s before anything else happens.
 * Charts, tables, CSV, tooltips and transforms all read it. A wide view (`years: {}`)
 * is only ever *derived* (see `toWide`), never a pipeline stage.
 */

/** The IAMC identity dimensions. A series is the tuple of every dimension that varies. */
export const DIMS = ['model', 'scenario', 'region', 'variable', 'unit'] as const;
export type Dim = (typeof DIMS)[number];

/** One observation. Always long. */
export interface IamcPoint {
	model: string;
	scenario: string;
	region: string;
	variable: string;
	unit: string;
	/** A number, never Date-derived (IAM PARIS finding A1). */
	year: number;
	/** `null` = missing; `0` = a real zero (finding A2). */
	value: number | null;
	/** Lower / upper bound, set by `aggregate` with a band (ensemble spread). */
	lo?: number | null;
	hi?: number | null;
	/** How many observations an aggregated value summarises. */
	n?: number;
	/** Set by `threshold`: the point meets the rule set. */
	flagged?: boolean;
	/** Carried through, never used for identity: workspace, resultId, upload batch… */
	meta?: Record<string, unknown>;
}

export interface IamcFrame {
	points: IamcPoint[];
	/** Distinct values per dimension, in data order. */
	dims: Record<Dim, string[]>;
	/** Sorted distinct years. */
	years: number[];
	/** Dimensions with more than one value — the series identity. */
	varying: Dim[];
	/** True when some point carries a band (`lo`/`hi`). */
	hasBand: boolean;
}

/**
 * A data repair or caveat, shown to the reader rather than applied silently
 * (the data-story adapters' idea, generalised).
 */
export interface Check {
	/** info: how the data was read · fixed: a repair was applied · caveat: read with care. */
	level: 'info' | 'fixed' | 'caveat' | 'error';
	title: string;
	detail?: string;
}

/** Where a frame's numbers came from. Shown next to the figure and in exports. */
export interface Provenance {
	/** e.g. "Synthetic demo data", "IAM PARIS results API", "Uploaded file". */
	label: string;
	detail?: string;
}

export interface FrameResult {
	frame: IamcFrame;
	checks: Check[];
	provenance?: Provenance;
}
