import { describe, expect, test } from 'vitest';

import { resultRows } from '#lib/atlas-data.js';
import { defineSpec } from '../spec.js';
import { atlasFixture, BASELINE_SCENARIO } from './adapters/atlas-fixture.js';
import { buildFrame, filterRows, valueDomain } from './transform.js';
import type { IamcRow } from './types.js';

const rows = atlasFixture().rows;

const comparison = (transform?: Parameters<typeof defineSpec>[0]['transform']) =>
	defineSpec({
		kind: 'line',
		query: { variable: ['Industrial emissions'], scenario: [BASELINE_SCENARIO, 'Circularity'] },
		seriesBy: ['scenario'],
		reference: { scenario: BASELINE_SCENARIO },
		transform,
		y: { nice: 25 }
	});

describe('buildFrame', () => {
	test('pivots long IAMC rows into one column per series, years ascending', () => {
		const frame = buildFrame(rows, comparison());
		expect(frame.years).toEqual([2020, 2025, 2030, 2035, 2040, 2045, 2050]);
		expect(frame.series.map((s) => s.key)).toEqual([BASELINE_SCENARIO, 'Circularity']);
		expect(frame.reference?.key).toBe(BASELINE_SCENARIO);
		expect(frame.rows.at(-1)).toEqual({ year: 2050, Baseline: 82, Circularity: 54 });
		expect(frame.units).toEqual(['Index 2020=100']);
	});

	test('difference-percent matches the results explorer arithmetic', () => {
		const frame = buildFrame(rows, comparison({ kind: 'difference-percent' }));
		const expected = resultRows('circularity', 'emissions').map((r) => r.difference);
		expect(frame.rows.map((r) => r.Circularity)).toEqual(expected);
		expect(frame.rows.every((r) => r.Baseline === 0)).toBe(true);
		expect(frame.units).toEqual(['%']);
	});

	test('index rebases each series at the base year', () => {
		const frame = buildFrame(rows, comparison({ kind: 'index', baseYear: 2030 }));
		const at2030 = frame.rows.find((r) => r.year === 2030)!;
		expect(at2030.Baseline).toBe(100);
		expect(at2030.Circularity).toBe(100);
	});

	test('missing observations become explicit nulls, never zeros', () => {
		const gappy: IamcRow[] = [
			{ model: 'M', scenario: 'A', region: 'EU', variable: 'V', unit: 'u', year: 2020, value: 1 },
			{ model: 'M', scenario: 'B', region: 'EU', variable: 'V', unit: 'u', year: 2030, value: 2 }
		];
		const frame = buildFrame(
			gappy,
			defineSpec({ kind: 'line', query: {}, seriesBy: ['scenario'] })
		);
		expect(frame.rows).toEqual([
			{ year: 2020, A: 1, B: null },
			{ year: 2030, A: null, B: 2 }
		]);
	});
});

test('filterRows honours dimension lists and the year window', () => {
	const filtered = filterRows(rows, { scenario: ['Efficiency'], years: [2030, 2040] });
	expect(new Set(filtered.map((r) => r.scenario))).toEqual(new Set(['Efficiency']));
	expect(Math.min(...filtered.map((r) => r.year))).toBe(2030);
	expect(Math.max(...filtered.map((r) => r.year))).toBe(2040);
});

test('valueDomain starts at zero and rounds the top up to the step', () => {
	const spec = comparison();
	expect(valueDomain(buildFrame(rows, spec), spec)).toEqual([0, 100]);
});
