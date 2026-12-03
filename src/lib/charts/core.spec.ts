import { describe, expect, test, vi } from 'vitest';

import {
	fromIamcLong,
	fromIamcWide,
	fromRaw,
	fromResultsApi,
	parseCsv
} from './adapters/adapters.js';
import { resultsApiSample, syntheticDataset } from './demo/synthetic.js';
import { createLabelFormatter, resolveEncoding, resolveYear } from './encoding/encoding.js';
import { createFrame, filterPoints, toCsv, toWide } from './frame/frame.js';
import type { IamcPoint } from './frame/types.js';
import { buildChartModel } from './model/model.js';
import { createLoader } from './query/loader.js';
import { migrateSpec } from './spec/migrate.js';
import { applyTransforms, type Transform } from './transforms/transforms.js';

const p = (o: Partial<IamcPoint> & { year: number; value: number | null }): IamcPoint => ({
	model: 'M',
	scenario: 'S',
	region: 'R',
	variable: 'V',
	unit: 'u',
	...o
});

const run = (points: IamcPoint[], ...t: Transform[]) => applyTransforms(createFrame(points), t);
const values = (points: IamcPoint[], where: Partial<IamcPoint> = {}) =>
	points
		.filter((q) => Object.entries(where).every(([k, v]) => q[k as keyof IamcPoint] === v))
		.sort((a, b) => a.year - b.year)
		.map((q) => (q.value === null ? null : Math.round(q.value * 1000) / 1000));

describe('frame', () => {
	test('indexes dimensions in data order and finds what varies', () => {
		const f = createFrame([
			p({ year: 2030, value: 1, scenario: 'B' }),
			p({ year: 2020, value: 2, scenario: 'A' })
		]);
		expect(f.dims.scenario).toEqual(['B', 'A']);
		expect(f.years).toEqual([2020, 2030]);
		expect(f.varying).toEqual(['scenario']);
	});

	test('the wide view and CSV come from the same frame, gaps stay empty', () => {
		const f = createFrame([
			p({ year: 2020, value: 1 }),
			p({ year: 2030, value: null }),
			p({ year: 2030, value: 3, region: 'Q' })
		]);
		const { rows } = toWide(f);
		expect(rows[0]['2030']).toBeNull();
		expect(rows[1]['2020']).toBeNull();
		expect(toCsv(f).split('\r\n')[0]).toBe('Model,Scenario,Region,Variable,Unit,2020,2030');
	});
});

describe('adapters', () => {
	test('results API: modelName → model, years as text, padding past the horizon → null, real zeros kept', () => {
		const { frame, checks } = fromResultsApi([
			{
				modelName: 'A',
				scenario: 'S',
				region: 'R',
				variable: 'V',
				unit: 'u',
				years: '{"2020":5,"2030":0,"2040":2,"2050":0,"2060":0}'
			},
			{
				modelName: 'A',
				scenario: 'S',
				region: 'R',
				variable: 'W',
				unit: 'u',
				years: { 2020: 1, 2030: 1, 2040: 1, 2050: 0, 2060: 0 }
			}
		]);
		expect(frame.dims.model).toEqual(['A']);
		expect(values(frame.points, { variable: 'V' })).toEqual([5, 0, 2, null, null]);
		expect(checks.map((c) => c.title).join()).toMatch(/Parsed years/);
		expect(checks.map((c) => c.title).join()).toMatch(/4 zero values/);
	});

	test('the synthetic API sample loses only IAM-D padding', () => {
		const { frame } = fromResultsApi(resultsApiSample());
		const d = frame.points.filter((q) => q.model === 'IAM-D' && q.year > 2050);
		expect(d.length).toBeGreaterThan(0);
		expect(d.every((q) => q.value === null)).toBe(true);
		expect(
			frame.points.filter((q) => q.model === 'IAM-C' && q.year > 2050).every((q) => q.value !== 0)
		).toBe(true);
	});

	test('IAMC wide and long tables, case-insensitive headers', () => {
		const wide = fromIamcWide([
			{
				MODEL: 'M',
				Scenario: 'S',
				region: 'R',
				Variable: 'V',
				Unit: 'u',
				'2020': '1.5',
				'2030': ''
			}
		]);
		expect(values(wide.frame.points)).toEqual([1.5, null]);
		const long = fromIamcLong([
			{ model: 'M', scenario: 'S', region: 'R', variable: 'V', unit: 'u', year: '2020', value: '2' }
		]);
		expect(long.frame.points[0]).toMatchObject({ year: 2020, value: 2 });
	});

	test('raw text: CSV with quotes and comments, JSON, format detection', () => {
		expect(parseCsv('# note\nModel,Variable\n"A, B","x ""y"""')).toEqual([
			{ Model: 'A, B', Variable: 'x "y"' }
		]);
		expect(
			fromRaw('Model,Scenario,Region,Variable,Unit,2020\nM,S,R,V,u,4').frame.points[0].value
		).toBe(4);
		expect(
			fromRaw(
				'[{"model":"M","scenario":"S","region":"R","variable":"V","unit":"u","year":2020,"value":3}]'
			).checks[0].title
		).toMatch(/iamc long/);
		expect(fromRaw('{oops').checks[0].level).toBe('error');
	});
});

describe('transforms', () => {
	const two = [
		p({ scenario: 'A', year: 2020, value: 100 }),
		p({ scenario: 'A', year: 2030, value: 50 }),
		p({ scenario: 'B', year: 2020, value: 10 }),
		p({ scenario: 'B', year: 2030, value: 20 })
	];

	test('indexTo takes the base from each series, including the first one (B2, B3)', () => {
		const { frame } = run(two, { type: 'indexTo', year: 2020, as: 'percent' });
		expect(values(frame.points, { scenario: 'A' })).toEqual([0, -50]);
		expect(values(frame.points, { scenario: 'B' })).toEqual([0, 100]);
		expect(frame.dims.unit).toEqual(['% vs 2020']);
	});

	test('shareOf matches the total per model, scenario, region and year (B4)', () => {
		const pts = ['R1', 'R2'].flatMap((region, i) => [
			p({ region, variable: 'PE', year: 2020, value: 100 * (i + 1) }),
			p({ region, variable: 'PE|Solar', year: 2020, value: 10 })
		]);
		const { frame } = run(pts, { type: 'shareOf', total: 'PE' });
		expect(values(frame.points, { region: 'R1' })).toEqual([10]);
		expect(values(frame.points, { region: 'R2' })).toEqual([5]);
		expect(frame.dims.variable).toEqual(['PE|Solar']);
	});

	test('changeInShare in percentage points', () => {
		const pts = [2020, 2030].flatMap((year, i) => [
			p({ variable: 'T', year, value: 100 }),
			p({ variable: 'X', year, value: 10 + 20 * i })
		]);
		const { frame } = run(pts, { type: 'changeInShare', total: 'T', baseYear: 2020, as: 'points' });
		expect(values(frame.points)).toEqual([0, 20]);
	});

	test('diffVs a reference scenario drops the reference by default', () => {
		const { frame } = run(two, { type: 'diffVs', dim: 'scenario', reference: 'A', as: 'percent' });
		expect(frame.dims.scenario).toEqual(['B']);
		expect(values(frame.points)).toEqual([-90, -60]);
	});

	test('aggregate: median with a min–max band over models', () => {
		const pts = [1, 2, 9].map((value, i) => p({ model: `M${i}`, year: 2020, value }));
		const { frame } = run(pts, {
			type: 'aggregate',
			over: 'model',
			stat: 'median',
			band: 'minmax'
		});
		expect(frame.points).toHaveLength(1);
		expect(frame.points[0]).toMatchObject({
			value: 2,
			lo: 1,
			hi: 9,
			n: 3,
			model: 'Median of 3 models'
		});
		expect(frame.hasBand).toBe(true);
	});

	test('interpolate fills interior gaps per series on the years present, never extrapolates (A8)', () => {
		const pts = [
			p({ scenario: 'A', year: 2020, value: 0 }),
			p({ scenario: 'A', year: 2030, value: 10 }),
			p({ scenario: 'B', year: 2020, value: 0 }),
			p({ scenario: 'B', year: 2025, value: 5 }),
			p({ scenario: 'B', year: 2030, value: 10 }),
			p({ scenario: 'B', year: 2040, value: 30 })
		];
		const { frame } = run(pts, { type: 'interpolate', step: 'auto' });
		expect(values(frame.points, { scenario: 'A' })).toEqual([0, 5, 10]);
		expect(values(frame.points, { scenario: 'B' })).toEqual([0, 5, 10, 30]);
	});

	test('cumulative uses the trapezoid rule and drops /yr from the unit', () => {
		const pts = [
			p({ unit: 'Mt CO2/yr', year: 2020, value: 10 }),
			p({ unit: 'Mt CO2/yr', year: 2030, value: 30 })
		];
		const { frame } = run(pts, { type: 'cumulative' });
		expect(values(frame.points)).toEqual([0, 200]);
		expect(frame.dims.unit).toEqual(['Mt CO2']);
	});

	test('convertUnit scales values and bands, and reports what it cannot convert', () => {
		const { frame, checks } = run(
			[
				p({ unit: 'Mt CO2/yr', year: 2020, value: 1500 }),
				p({ unit: 'EJ/yr', variable: 'E', year: 2020, value: 1 })
			],
			{
				type: 'convertUnit',
				to: 'Gt CO2/yr'
			}
		);
		expect(values(frame.points, { variable: 'V' })).toEqual([1.5]);
		expect(checks[0].title).toMatch(/EJ\/yr/);
	});

	test('threshold combines rules with all/any, a rule naming a variable applies only to it (B5)', () => {
		const pts = [
			p({ variable: 'X', year: 2020, value: 5 }),
			p({ variable: 'Y', year: 2020, value: 50 })
		];
		const rules = [
			{ op: '>' as const, value: 10 },
			{ op: '<' as const, value: 100, variable: 'Y' }
		];
		const all = run(pts, { type: 'threshold', rules, logic: 'all' }).frame.points;
		expect(all.map((q) => q.flagged)).toEqual([false, true]);
		const any = run(pts, { type: 'threshold', rules: [{ op: '<', value: 10 }], logic: 'any' }).frame
			.points;
		expect(any.map((q) => q.flagged)).toEqual([true, false]);
		expect(all.map((q) => q.value)).toEqual([5, 50]);
	});

	test('a failing step is reported and skipped', () => {
		const { frame, checks } = run(two, {
			type: 'diffVs',
			dim: 'scenario',
			reference: 'nope',
			as: 'diff'
		});
		expect(checks[0].level).toBe('error');
		expect(frame.points.every((q) => q.value === null)).toBe(true);
	});
});

describe('encoding', () => {
	const ensemble = createFrame(
		['A', 'B'].flatMap((model) =>
			['S1', 'S2'].flatMap((scenario) =>
				[2020, 2030].map((year) => p({ model, scenario, year, value: 1 }))
			)
		)
	);

	test('series identity covers every varying dimension (A3): colour by scenario, dash by model', () => {
		const enc = resolveEncoding(ensemble, { x: 'auto', color: 'auto', dash: 'auto' }, 'line');
		expect(enc).toMatchObject({
			x: 'year',
			color: 'scenario',
			dash: 'model',
			series: ['scenario', 'model']
		});
		const model = buildChartModel(ensemble, enc);
		expect(model.panels[0].series).toHaveLength(4);
		expect(new Set(model.panels[0].series.map((s) => s.dash)).size).toBe(2);
	});

	test('a saved manual choice wins over detection (A6)', () => {
		const enc = resolveEncoding(ensemble, { x: 'year', color: 'model' }, 'line');
		expect(enc.color).toBe('model');
		expect(enc.auto.color).toBe(false);
	});

	test('a category axis gets a year with data, never an empty default (A5)', () => {
		const f = createFrame([
			p({ year: 2025, value: 1, region: 'A' }),
			p({ year: 2025, value: 2, region: 'B' }),
			p({ year: 2030, value: 3, region: 'A' })
		]);
		expect(resolveYear(f, 'latest')).toBe(2025);
		expect(resolveYear(f, 2030)).toBe(2030);
		expect(resolveYear(f, 2020)).toBe(2025);
		const enc = resolveEncoding(f, { x: 'region', color: 'auto' }, 'column');
		expect(enc.year).toBe(2025);
	});

	test('variable prefixes are stripped once per chart', () => {
		const fmt = createLabelFormatter(['Primary Energy|Coal', 'Primary Energy|Gas']);
		expect(fmt.prefix).toBe('Primary Energy');
		expect(fmt.format('Primary Energy|Coal')).toBe('Coal');
		expect(createLabelFormatter(['A|B']).prefix).toBe('');
	});

	test('stacked domain sums positives and negatives separately', () => {
		const f = createFrame([
			p({ variable: 'a', year: 2020, value: 5 }),
			p({ variable: 'b', year: 2020, value: 7 }),
			p({ variable: 'c', year: 2020, value: -3 })
		]);
		const enc = resolveEncoding(f, { x: 'year', color: 'variable', stack: true }, 'column');
		expect(buildChartModel(f, enc).yDomain).toEqual([-3, 12]);
	});
});

describe('migrateSpec (v1 → v2)', () => {
	test('maps a typical saved bar config, keeps intent, drops dead fields', () => {
		const v1 = {
			title: 'CO2',
			dataSource: 'api',
			selectedStudy: 'paris',
			selectedWorkspace: 'eu',
			queryFilters: {
				scenario: ['CP', 'NDC'],
				region: ['EU27', 'World'],
				modelName: ['GCAM'],
				years: [2020, 2050]
			},
			visualizationType: 'bar',
			groupByField: 'region',
			xKey: 'scenario',
			selectedYear: null,
			transitionChartMode: true,
			swapAxes: true,
			stackField: 'scenario',
			hideSources: true,
			metadata: { calculationMode: 'percentageChange', selectedBaseYear: 2020, showLabels: true },
			display: { height: 'full', palette: 'okabeIto' }
		};
		const v2 = migrateSpec(JSON.stringify(v1));
		expect(v2).toMatchObject({
			version: 2,
			source: { kind: 'results', study: 'paris', workspace: 'eu' },
			query: {
				scenario: ['CP', 'NDC'],
				region: ['EU27', 'World'],
				model: ['GCAM'],
				years: [2020, 2050]
			},
			chart: {
				type: 'column',
				encoding: { x: 'scenario', color: 'region', stack: true, year: 'latest' }
			},
			transforms: [{ type: 'indexTo', year: 2020, as: 'percent' }],
			display: { height: 'tall', palette: 'okabeIto', labels: true }
		});
		expect(JSON.stringify(v2)).not.toMatch(/swapAxes|stackField|hideSources/);
		expect(migrateSpec(v2)).toBe(v2);
	});

	test('a grouping v1 would have detected anyway is saved as auto', () => {
		const v2 = migrateSpec({
			queryFilters: { scenario: ['a', 'b'] },
			groupByField: 'scenario',
			visualizationType: 'line'
		});
		expect(v2.chart.encoding.color).toBe('auto');
	});

	test('upload id as string or object, raw data, threshold rules', () => {
		expect(migrateSpec({ dataSource: 'upload', uploadBatchInfo: 'b1' }).source).toEqual({
			kind: 'upload',
			batchId: 'b1'
		});
		expect(migrateSpec({ dataSource: 'upload', uploadBatchInfo: { id: 'b2' } }).source).toEqual({
			kind: 'upload',
			batchId: 'b2'
		});
		expect(migrateSpec({ dataSource: 'raw', rawData: '[]' }).source).toEqual({
			kind: 'inline',
			format: 'auto',
			data: '[]'
		});
		const t = migrateSpec({
			metadata: {
				enableHighlighting: true,
				filters: [
					{ operator: '>', value: 10, logic: 'OR', active: true },
					{ operator: '<', value: 3, active: false }
				]
			}
		}).transforms;
		expect(t).toEqual([{ type: 'threshold', rules: [{ op: '>', value: 10 }], logic: 'any' }]);
		expect(migrateSpec('not json').version).toBe(2);
	});
});

describe('loader', () => {
	const rows = [
		{ modelName: 'M', scenario: 'S', region: 'R', variable: 'V', unit: 'u', years: { 2020: 1 } }
	];
	const source = { kind: 'results', study: 's', workspace: 'w' } as const;

	test('caches by normalised request, dedupes in flight, maps model → modelName for the API', async () => {
		const fetchResults = vi.fn(() => Promise.resolve(rows));
		const loader = createLoader({ client: { fetchResults } });
		const [a, b] = await Promise.all([
			loader.load(source, { scenario: ['B', 'A'], model: ['M'], years: [2020, 2030] }),
			loader.load(source, { model: ['M'], scenario: ['A', 'B'] })
		]);
		expect(a).toBe(b);
		await loader.load(source, { scenario: ['A', 'B'], model: ['M'] });
		expect(fetchResults).toHaveBeenCalledTimes(1);
		expect((fetchResults.mock.calls[0] as unknown[])[0]).toMatchObject({
			modelName: ['M'],
			study: ['s'],
			workspace_code: ['w']
		});
	});

	test('aborts the request only when every caller has gone', async () => {
		let seen: AbortSignal | undefined;
		const fetchResults = vi.fn((_: unknown, signal: AbortSignal) => {
			seen = signal;
			return new Promise<typeof rows>((resolve) => setTimeout(() => resolve(rows), 20));
		});
		const loader = createLoader({ client: { fetchResults } });
		const c1 = new AbortController();
		const c2 = new AbortController();
		const first = loader.load(source, {}, { signal: c1.signal });
		const second = loader.load(source, {}, { signal: c2.signal });
		c1.abort();
		await expect(first).rejects.toThrow(/aborted/);
		expect(seen?.aborted).toBe(false);
		c2.abort();
		await expect(second).rejects.toThrow(/aborted/);
		expect(seen?.aborted).toBe(true);
	});

	test('limits concurrency', async () => {
		let running = 0;
		let peak = 0;
		const fetchResults = vi.fn(async () => {
			peak = Math.max(peak, ++running);
			await new Promise((r) => setTimeout(r, 5));
			running--;
			return rows;
		});
		const loader = createLoader({ client: { fetchResults }, concurrency: 2 });
		await Promise.all(['a', 'b', 'c', 'd', 'e'].map((s) => loader.load(source, { scenario: [s] })));
		expect(peak).toBe(2);
	});

	test('applies dimension filters to inline data and reports an empty result', async () => {
		const loader = createLoader();
		const data = 'Model,Scenario,Region,Variable,Unit,2020\nM,A,R,V,u,1\nM,B,R,V,u,2';
		const r = await loader.load({ kind: 'inline', format: 'auto', data }, { scenario: ['B'] });
		expect(r.frame.dims.scenario).toEqual(['B']);
		const none = await loader.load({ kind: 'inline', format: 'auto', data }, { scenario: ['Z'] });
		expect(none.checks.at(-1)?.level).toBe('error');
	});
});

describe('synthetic demo data', () => {
	const { frame } = syntheticDataset();

	test('totals are the sum of their parts (shares are meaningful)', () => {
		const at = (variable: string) =>
			filterPoints(frame.points, {
				model: ['IAM-A'],
				scenario: ['NDC'],
				region: ['World'],
				variable: [variable]
			}).find((q) => q.year === 2050)!.value!;
		const fuels = ['Coal', 'Gas', 'Oil', 'Nuclear', 'Hydro', 'Biomass', 'Wind', 'Solar'];
		const sum = fuels.reduce((a, f) => a + at(`Primary Energy|${f}`), 0);
		expect(Math.abs(sum - at('Primary Energy'))).toBeLessThan(0.05);
	});

	test('IAM-D stops in 2050; IAM-C is decadal after 2050', () => {
		expect(Math.max(...frame.points.filter((q) => q.model === 'IAM-D').map((q) => q.year))).toBe(
			2050
		);
		expect(frame.points.some((q) => q.model === 'IAM-C' && q.year === 2055)).toBe(false);
	});

	test('net-zero scenario reaches about zero CO2 by 2050', () => {
		const v = filterPoints(frame.points, {
			model: ['IAM-A'],
			scenario: ['Net Zero 2050'],
			region: ['World'],
			variable: ['Emissions|CO2']
		}).find((q) => q.year === 2050)!.value!;
		expect(Math.abs(v)).toBeLessThan(3000);
	});
});
