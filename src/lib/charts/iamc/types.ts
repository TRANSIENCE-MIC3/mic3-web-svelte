/**
 * IAMC data, as the chart engine sees it.
 *
 * Both MIC3 and IAM PARIS speak the IAMC template: one observation per
 * (model, scenario, region, variable, unit, year). The engine only ever consumes this
 * long format; whatever an API returns (pyam/IXMP4 wide tables, IAM PARIS result rows,
 * mic3-api run artifacts) is normalised to it by an adapter in `iamc/adapters/`.
 */

export const IAMC_DIMENSIONS = ['model', 'scenario', 'region', 'variable', 'unit'] as const;
export type IamcDimension = (typeof IAMC_DIMENSIONS)[number];

export type IamcRow = {
	model: string;
	scenario: string;
	region: string;
	/** Pipe-separated hierarchy, e.g. `Emissions|CO2|Energy|Demand|Industry`. */
	variable: string;
	unit: string;
	year: number;
	/** `null` means reported-as-missing, which is different from absent. */
	value: number | null;
};

/** Filter over the long table. Omitted dimension = no constraint. */
export type IamcQuery = Partial<Record<IamcDimension, readonly string[]>> & {
	years?: readonly [from: number, to: number];
};

/** Picks one series by fixing some dimensions, e.g. `{ scenario: 'Baseline' }`. */
export type SeriesSelector = Partial<Record<IamcDimension, string>>;

/** Where a figure's numbers came from. Travels with every chart, export and manifest. */
export type Provenance = {
	/** e.g. 'Illustrative - not model output', 'mic3-api run', 'IAM PARIS database'. */
	status: string;
	source: string;
	version?: string;
	/** Run ids, DOIs, dataset versions. */
	references?: readonly string[];
	transformations?: readonly string[];
};

/** A long table plus what it is. The unit of exchange between adapters and the engine. */
export type IamcDataset = {
	rows: readonly IamcRow[];
	provenance: Provenance;
};
