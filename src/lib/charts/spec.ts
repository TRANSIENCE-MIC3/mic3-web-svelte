import type { IamcDimension, IamcQuery, SeriesSelector } from './iamc/types.js';

/**
 * A chart, declaratively. Plain JSON on purpose: it is what gets saved, shared in a URL,
 * embedded in a board/poster, and written into an export manifest. Renderers never
 * read anything that is not in the spec plus the data.
 *
 * Versioned so persisted specs (IAM PARIS saved graphs, MIC3 result views) can be
 * migrated rather than broken — see `legacy` adapters in the engine plan.
 */
export type ChartSpec = {
	version: 1;
	kind: ChartKind;
	query: IamcQuery;
	/** Dimensions whose values form one series (the rest must be fixed by the query). */
	seriesBy: readonly IamcDimension[];
	/** Small multiples: one panel per value of this dimension. */
	facetBy?: IamcDimension;
	transform?: Transform;
	/** Drawn neutral and, for line charts, as the far side of the gap band. */
	reference?: SeriesSelector;
	y?: {
		/** Start the value axis at zero (default true: an index chart is never truncated). */
		zero?: boolean;
		/** Round the axis top up to this step. */
		nice?: number;
		label?: string;
	};
	/** Name series by these dimensions (default: `seriesBy`). */
	labelBy?: readonly IamcDimension[];
	title?: string;
};

export type ChartKind = 'line' | 'area' | 'stacked-area' | 'bar' | 'stacked-bar' | 'table';

export type Transform =
	| { kind: 'none' }
	/** Rebase every series to 100 at `baseYear`. */
	| { kind: 'index'; baseYear: number }
	/** `(series / reference − 1) × 100` per year; needs `spec.reference`. */
	| { kind: 'difference-percent' }
	/** `series − reference` per year; needs `spec.reference`. */
	| { kind: 'difference' }
	/** Share of the per-year total across series, in percent. */
	| { kind: 'share' };

export function defineSpec(spec: Omit<ChartSpec, 'version'>): ChartSpec {
	return { version: 1, ...spec };
}
