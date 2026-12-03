// @ts-nocheck -- ported verbatim from mic3-web/tests (plain JS).
import { assert, test } from 'vitest';
import {
	addSubmitted,
	defaultParameters,
	errorDetail,
	mergeRuns,
	parseParameters,
	releaseLabel
} from './runs.js';

const schema = {
	required: ['mode'],
	properties: { mode: { type: 'string', enum: ['buildings', 'other'] } }
};

test('parameters start from the release schema', () => {
	assert.deepEqual(defaultParameters(schema), { mode: 'buildings' });
	assert.deepEqual(defaultParameters({}), {});
});

test('only JSON objects are accepted as parameters', () => {
	assert.deepEqual(parseParameters('{"mode":"buildings"}'), { value: { mode: 'buildings' } });
	for (const text of ['', '{', '[]', 'null', '1', '"mode"'])
		assert.ok('error' in parseParameters(text), text);
});

test('runs merge by id, newest first, and summaries keep known artifacts', () => {
	const a = {
		id: 'a',
		status: 'running',
		created_at: '2026-11-01T00:00:00Z',
		artifacts: [{ name: 'x', size_bytes: 1 }]
	};
	const b = { id: 'b', status: 'queued', created_at: '2026-11-02T00:00:00Z' };
	const merged = mergeRuns([a], [b, { id: 'a', status: 'succeeded', created_at: a.created_at }]);
	assert.deepEqual(
		merged.map((r) => [r.id, r.status]),
		[
			['b', 'queued'],
			['a', 'succeeded']
		]
	);
	assert.strictEqual(merged[1].artifacts.length, 1);
});

test('a late submission response neither regresses nor duplicates a streamed run', () => {
	const streamed = [{ id: 'a', status: 'running', created_at: '2026-11-01T00:00:00Z' }];
	assert.strictEqual(addSubmitted(streamed, { id: 'a', status: 'queued' }), streamed);
	assert.deepEqual(
		addSubmitted(streamed, { id: 'b', status: 'queued' }).map((r) => r.id),
		['b', 'a']
	);
});

test('labels and API errors are readable', () => {
	const digest = 'a'.repeat(64);
	assert.strictEqual(
		releaseLabel(`ghcr.io/x/mic3-api:0.1.12@sha256:${digest}`),
		'0.1.12 · aaaaaaaaaaaa'
	);
	assert.strictEqual(releaseLabel(`ghcr.io/x/eu-mfa@sha256:${digest}`), 'aaaaaaaaaaaa');
	assert.strictEqual(errorDetail({ detail: 'Unsupported mode.' }, 'x'), 'Unsupported mode.');
	assert.strictEqual(
		errorDetail({ detail: [{ loc: ['body', 'parameters'], msg: 'Field required' }] }, 'x'),
		'parameters: Field required'
	);
	assert.strictEqual(errorDetail(null, 'fallback'), 'fallback');
});
