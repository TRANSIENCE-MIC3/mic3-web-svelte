import {
	DATA_STATUS,
	FIXTURE_VERSION,
	REGION,
	UNIT,
	baseline,
	caseIds,
	cases,
	metricLabels,
	years,
	type Metric
} from '#lib/atlas-data.js';
import type { IamcDataset, IamcRow } from '../types.js';

/**
 * The hand-authored Transition Atlas fixture as IAMC rows, so example charts run
 * on the same engine that will chart real model output. Still illustrative: the
 * provenance says so, and every consumer shows it.
 */
export const FIXTURE_MODEL = 'OPEN-GEM ⇄ OPEN-PROM (illustrative)';
export const BASELINE_SCENARIO = 'Baseline';

export function atlasFixture(): IamcDataset {
	const rows: IamcRow[] = [];
	for (const metric of ['emissions', 'energy'] as Metric[]) {
		const variable = metricLabels[metric];
		const push = (scenario: string, values: readonly number[]) =>
			years.forEach((year, i) =>
				rows.push({
					model: FIXTURE_MODEL,
					scenario,
					region: REGION,
					variable,
					unit: UNIT,
					year,
					value: values[i]
				})
			);
		push(BASELINE_SCENARIO, baseline[metric]);
		for (const id of caseIds) push(cases[id].short, cases[id][metric]);
	}
	return {
		rows,
		provenance: {
			status: DATA_STATUS,
			source: 'Hand-authored illustrative fixture',
			version: FIXTURE_VERSION
		}
	};
}
