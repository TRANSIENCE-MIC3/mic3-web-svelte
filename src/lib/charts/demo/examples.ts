import type { ChartSpec } from '../spec/types.js';

/** Demo specs over the synthetic dataset — one or more per chart type and transform. */
const base = (
	s: Omit<ChartSpec, 'version' | 'source' | 'display'> & Partial<Pick<ChartSpec, 'display'>>
): ChartSpec => ({
	version: 2,
	source: { kind: 'dataset', id: 'synthetic' },
	display: {},
	...s
});

const CO2 = 'Emissions|CO2';

export const EXAMPLES: ChartSpec[] = [
	base({
		title: 'World CO₂ emissions by scenario',
		description: 'One model, four scenarios. Colour is detected automatically from what varies.',
		query: { model: ['IAM-A'], region: ['World'], variable: [CO2] },
		transforms: [],
		chart: { type: 'line', encoding: { x: 'auto', color: 'auto', dash: 'auto', facet: 'none' } }
	}),
	base({
		title: 'Two models × three scenarios',
		description:
			'Series identity is every varying dimension: colour by scenario, dash by model. Nothing is merged.',
		query: {
			model: ['IAM-A', 'IAM-D'],
			scenario: ['Current Policies', 'NDC', 'Net Zero 2050'],
			region: ['World'],
			variable: [CO2]
		},
		transforms: [],
		chart: {
			type: 'line',
			encoding: { x: 'year', color: 'scenario', dash: 'model', facet: 'none' }
		}
	}),
	base({
		title: 'Model ensemble: median and range',
		description:
			'Aggregate over models (median, min–max band). IAM-D stops in 2050, so the band narrows to three models after.',
		query: { region: ['World'], variable: [CO2], scenario: ['Current Policies', 'Net Zero 2050'] },
		transforms: [{ type: 'aggregate', over: 'model', stat: 'median', band: 'minmax' }],
		chart: { type: 'band', encoding: { x: 'year', color: 'scenario', dash: 'none', facet: 'none' } }
	}),
	base({
		title: 'Primary energy mix — Net Zero 2050',
		description: 'Stacked area; the common "Primary Energy|" prefix is stripped from labels once.',
		query: {
			model: ['IAM-A'],
			scenario: ['Net Zero 2050'],
			region: ['World'],
			variable: [
				'Primary Energy|Coal',
				'Primary Energy|Gas',
				'Primary Energy|Oil',
				'Primary Energy|Nuclear',
				'Primary Energy|Hydro',
				'Primary Energy|Biomass',
				'Primary Energy|Wind',
				'Primary Energy|Solar'
			]
		},
		transforms: [],
		chart: { type: 'area', encoding: { x: 'year', color: 'variable', facet: 'none', stack: true } }
	}),
	base({
		title: 'Energy mix as shares, every 10 years',
		description:
			'Share of the total (the "Primary Energy" row, matched per year), stacked, with value labels.',
		query: {
			model: ['IAM-B'],
			scenario: ['NDC'],
			region: ['World'],
			variable: [
				'Primary Energy',
				'Primary Energy|Coal',
				'Primary Energy|Gas',
				'Primary Energy|Oil',
				'Primary Energy|Nuclear',
				'Primary Energy|Hydro',
				'Primary Energy|Biomass',
				'Primary Energy|Wind',
				'Primary Energy|Solar'
			],
			years: [2020, 2060]
		},
		transforms: [
			{ type: 'shareOf', total: 'Primary Energy' },
			{ type: 'yearRange', from: 2020, to: 2060 }
		],
		chart: {
			type: 'column',
			encoding: { x: 'year', color: 'variable', facet: 'none', stack: true }
		},
		display: { palette: 'cool', labels: true }
	}),
	base({
		title: 'CO₂ by region in 2050',
		description: 'A category axis with grouped columns; the year is chosen explicitly.',
		query: { model: ['IAM-A'], region: ['EU27', 'China', 'USA', 'India'], variable: [CO2] },
		transforms: [],
		chart: {
			type: 'column',
			encoding: { x: 'region', color: 'scenario', facet: 'none', stack: false, year: 2050 }
		}
	}),
	base({
		title: 'Emission change 2020 → 2040, NDC',
		description:
			'Change vs base year per series (each region against its own 2020), ranked; threshold highlights cuts deeper than 20 %.',
		query: {
			model: ['IAM-B'],
			scenario: ['NDC'],
			region: ['EU27', 'China', 'USA', 'India', 'World'],
			variable: [CO2]
		},
		transforms: [
			{ type: 'indexTo', year: 2020, as: 'percent' },
			{ type: 'threshold', rules: [{ op: '<', value: -20 }], logic: 'all' }
		],
		chart: {
			type: 'bar',
			encoding: { x: 'region', color: 'none', facet: 'none', year: 2040 },
			options: { sort: 'asc' }
		},
		display: { labels: true }
	}),
	base({
		title: 'Gap to Current Policies',
		description: 'Difference vs a reference scenario, in percent, for the other three.',
		query: { model: ['IAM-C'], region: ['World'], variable: [CO2] },
		transforms: [{ type: 'diffVs', dim: 'scenario', reference: 'Current Policies', as: 'percent' }],
		chart: {
			type: 'line',
			encoding: { x: 'year', color: 'scenario', dash: 'none', facet: 'none' }
		},
		annotations: [{ type: 'valueLine', value: 0 }]
	}),
	base({
		title: 'Cumulative CO₂ 2020–2100',
		description: 'Running carbon budget per scenario (trapezoid rule), in Gt.',
		query: { model: ['IAM-A'], region: ['World'], variable: [CO2] },
		transforms: [
			{ type: 'cumulative', from: 2020 },
			{ type: 'convertUnit', to: 'Gt CO2' }
		],
		chart: { type: 'line', encoding: { x: 'year', color: 'scenario', dash: 'none', facet: 'none' } }
	}),
	base({
		title: 'Scenarios across regions',
		description: 'Small multiples: one panel per region, shared value axis.',
		query: {
			model: ['IAM-A'],
			region: ['EU27', 'China', 'USA', 'India'],
			variable: [CO2],
			scenario: ['Current Policies', 'NDC', 'Net Zero 2050']
		},
		transforms: [{ type: 'indexTo', year: 2020, as: 'index' }],
		chart: {
			type: 'line',
			encoding: { x: 'year', color: 'scenario', dash: 'none', facet: 'region' }
		},
		display: { height: 'tall' }
	}),
	base({
		title: 'Carbon price by region — Net Zero 2050',
		description: 'Heatmap of series × years.',
		query: { model: ['IAM-A'], scenario: ['Net Zero 2050'], variable: ['Price|Carbon'] },
		transforms: [{ type: 'yearRange', from: 2020, to: 2080 }],
		chart: { type: 'heatmap', encoding: { x: 'year', color: 'none', facet: 'none' } },
		display: { height: 'compact' }
	}),
	base({
		title: 'GDP vs CO₂, by region',
		description: 'Scatter of two variables: one point per region and year, NDC, 2020–2060.',
		query: {
			model: ['IAM-A'],
			scenario: ['NDC'],
			region: ['EU27', 'China', 'USA', 'India'],
			variable: ['GDP|PPP', CO2],
			years: [2020, 2060]
		},
		transforms: [],
		chart: {
			type: 'scatter',
			encoding: { x: 'year', color: 'region', facet: 'none' },
			options: { xVariable: 'GDP|PPP', yVariable: CO2 }
		}
	}),
	base({
		title: 'IAM-C, interpolated after 2050',
		description:
			'IAM-C reports every 10 years after 2050; the faint bridge shows gaps. Remove the Interpolate step in the maker to compare.',
		query: {
			model: ['IAM-C'],
			scenario: ['NDC', 'Delayed Action'],
			region: ['India'],
			variable: [CO2]
		},
		transforms: [{ type: 'interpolate', step: 'auto' }],
		chart: {
			type: 'line',
			encoding: { x: 'year', color: 'scenario', dash: 'none', facet: 'none' }
		},
		display: { palette: 'okabeIto' }
	})
];
