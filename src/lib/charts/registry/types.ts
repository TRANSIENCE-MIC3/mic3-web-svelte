import type { ResolvedEncoding } from '../encoding/encoding.js';
import type { IamcFrame } from '../frame/types.js';
import type { ChartOptions, ChartTypeId, Encoding } from '../spec/types.js';

/**
 * Chart registry (blueprint §7.6): adding a chart type is one entry here plus one thin
 * renderer in `components/renderers`. The editor reads `defaults` and the capability
 * flags; the view asks `accepts` before drawing.
 */
export interface ChartType {
	id: ChartTypeId;
	label: string;
	description: string;
	/** `true`, or the reason this frame + encoding can't be drawn. */
	accepts(frame: IamcFrame, enc: ResolvedEncoding, options: ChartOptions): true | string;
	defaults: { encoding: Encoding; options?: ChartOptions };
	/** Which editor controls apply. */
	controls: {
		stack?: boolean;
		dash?: boolean;
		categoryAxis?: boolean;
		labels?: boolean;
		sort?: boolean;
		normalize?: boolean;
		scatterVariables?: boolean;
	};
}

const needsYears = (frame: IamcFrame) =>
	frame.years.length > 1
		? true
		: 'Needs more than one year — use a column chart for a single year.';

export const CHART_TYPES: Record<ChartTypeId, ChartType> = {
	line: {
		id: 'line',
		label: 'Line',
		description: 'Trajectories over time; colour and dash separate two dimensions.',
		accepts: needsYears,
		defaults: { encoding: { x: 'year', color: 'auto', dash: 'auto', facet: 'none' } },
		controls: { dash: true }
	},
	area: {
		id: 'area',
		label: 'Area',
		description: 'A mix over time, stacked: energy by fuel, emissions by sector.',
		accepts: needsYears,
		defaults: { encoding: { x: 'year', color: 'auto', facet: 'none', stack: true } },
		controls: { stack: true, normalize: true }
	},
	column: {
		id: 'column',
		label: 'Column',
		description: 'Grouped or stacked columns over years or across a dimension.',
		accepts: () => true,
		defaults: {
			encoding: { x: 'auto', color: 'auto', facet: 'none', stack: false, year: 'latest' }
		},
		controls: { stack: true, categoryAxis: true, labels: true, sort: true, normalize: true }
	},
	bar: {
		id: 'bar',
		label: 'Bar',
		description: 'Horizontal bars for ranking regions, models or scenarios in one year.',
		accepts: (_f, enc) =>
			enc.x === 'year' ? 'A bar chart ranks categories: choose a dimension for the axis.' : true,
		defaults: {
			encoding: { x: 'auto', color: 'auto', facet: 'none', stack: false, year: 'latest' },
			options: { sort: 'desc' }
		},
		controls: { stack: true, categoryAxis: true, labels: true, sort: true }
	},
	band: {
		id: 'band',
		label: 'Band',
		description: 'Ensemble median with its spread — needs an Aggregate step with a band.',
		accepts: (frame) =>
			frame.hasBand
				? needsYears(frame)
				: 'Add an "Aggregate" step with a band (e.g. median over models, min–max).',
		defaults: { encoding: { x: 'year', color: 'auto', dash: 'none', facet: 'none' } },
		controls: { dash: true }
	},
	scatter: {
		id: 'scatter',
		label: 'Scatter',
		description: 'One variable against another, e.g. GDP vs emissions.',
		accepts: (frame, _enc, o) =>
			!o.xVariable || !o.yVariable
				? 'Choose a variable for each axis.'
				: frame.dims.variable.includes(o.xVariable) && frame.dims.variable.includes(o.yVariable)
					? true
					: 'Both variables must be in the query.',
		defaults: { encoding: { x: 'year', color: 'auto', facet: 'none' } },
		controls: { scatterVariables: true }
	},
	heatmap: {
		id: 'heatmap',
		label: 'Heatmap',
		description: 'Series × years as a colour grid: many series at a glance.',
		accepts: needsYears,
		defaults: { encoding: { x: 'year', color: 'none', facet: 'none' } },
		controls: {}
	},
	table: {
		id: 'table',
		label: 'Table',
		description: 'The numbers, one row per series.',
		accepts: () => true,
		defaults: { encoding: { x: 'year', color: 'none' } },
		controls: {}
	}
};

export const CHART_TYPE_IDS = Object.keys(CHART_TYPES) as ChartTypeId[];
