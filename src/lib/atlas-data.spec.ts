// @ts-nocheck -- ported verbatim from mic3-web/tests (plain JS).
import { assert, test } from 'vitest';
import {
	cases,
	years,
	baseline,
	models,
	relationships,
	findModel,
	validCase,
	validMetric,
	resultRows,
	resultCsv,
	resultManifest
} from './atlas-data.js';

test('unknown URL scenarios and metrics resolve to safe defaults', () => {
	for (const value of [null, undefined, '', 'unknown', '__proto__']) {
		assert.strictEqual(validCase(value), 'circularity');
		assert.strictEqual(validMetric(value), 'emissions');
	}
	assert.strictEqual(validCase('efficiency'), 'efficiency');
	assert.strictEqual(validMetric('energy'), 'energy');
});

test('every scenario and metric has aligned, finite values and the declared index base', () => {
	for (const id of Object.keys(cases))
		for (const metric of ['emissions', 'energy']) {
			const rows = resultRows(id, metric);
			assert.strictEqual(rows.length, years.length);
			assert.strictEqual(rows[0].selected, 100);
			assert.strictEqual(rows[0].baseline, 100);
			assert.ok(
				rows.every(
					(r) => Number.isFinite(r.selected) && Number.isFinite(r.difference) && r.baseline > 0
				)
			);
			assert.deepEqual(
				rows.map((r) => r.baseline),
				baseline[metric]
			);
		}
});

test('percentage differences are relative to the baseline rather than index-point differences', () => {
	const last = resultRows('circularity', 'emissions').at(-1);
	assert.strictEqual(last.selected, 54);
	assert.strictEqual(last.baseline, 82);
	assert.ok(Math.abs(last.difference - -34.1463414634) < 0.000001);
});

test('each exported row carries honest data provenance and matches its selected metric', () => {
	const rows = resultCsv('efficiency', 'energy').split('\r\n');
	assert.strictEqual(rows.length, 8);
	assert.match(rows[0], /data_status,fixture_version,region,unit,metric,scenario/);
	for (const row of rows.slice(1))
		assert.match(
			row,
			/^Illustrative - not model output,0.1,EU illustration,Index 2020=100,energy,Efficiency,/
		);
	assert.match(rows.at(-1), /2050,108,64,-40.74$/);
});

test('the manifest never claims a model run or invents versions', () => {
	const manifest = resultManifest('circularity', 'emissions', '2026-10-27T00:00:00.000Z');
	assert.strictEqual(manifest.scientific_model_run, null);
	assert.strictEqual(manifest.model_versions, 'Not supplied');
	assert.strictEqual(manifest.uncertainty, 'Not supplied');
	assert.strictEqual(manifest.data_status, 'Illustrative - not model output');
	assert.deepEqual(manifest.horizon, { start: 2020, end: 2050, step_years: 5 });
});

test('the database is typed separately and only described couplings claim the brief', () => {
	assert.strictEqual(findModel('product-service').kind, 'Database');
	assert.strictEqual(findModel('nope'), undefined);
	assert.strictEqual(new Set(models.map((m) => m.id)).size, models.length);
	const ids = new Set(models.map((m) => m.id));
	for (const r of relationships) {
		assert.ok(ids.has(r.from) && ids.has(r.to), r.id);
		if (r.basis === 'Described in the MIC3 brief')
			assert.ok(
				[r.from, r.to].every((id) => id === 'open-gem' || id === 'open-prom'),
				r.id
			);
	}
});

test('exactly one prepared study rehearses a missing mapping', () => {
	const missing = Object.entries(cases).filter(([, c]) => c.mappings.some((m) => !m.prepared));
	assert.deepEqual(
		missing.map(([id]) => id),
		['efficiency']
	);
	assert.match(cases.efficiency.mappings.find((m) => !m.prepared).variable, /Hydrogen/);
});
