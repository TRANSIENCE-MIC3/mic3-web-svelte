import { fromRaw, fromResultsApi } from '../adapters/adapters.js';
import { createFrame, filterPoints } from '../frame/frame.js';
import { DIMS, type FrameResult } from '../frame/types.js';
import type { Query, Source } from '../spec/types.js';

/**
 * The query layer (blueprint §7.7): one loader for chart, table, CSV, editor and boards.
 *
 * - cache keyed by the normalised request (sorted keys and values; `years` removed,
 *   because the year range is a transform, not part of the request)
 * - in-flight dedupe: the same key shares one request
 * - abort: each caller passes its own signal; the request itself is aborted only when
 *   every caller waiting on it has gone
 * - a global concurrency limit (the IAM PARIS board's pool of 3, made general)
 */

/** Fetches IAMC result rows. The IAM PARIS API client plugs in here. */
export interface ResultsClient {
	fetchResults(
		payload: Record<string, string[]>,
		signal: AbortSignal
	): Promise<Record<string, unknown>[]>;
}

/** In-app datasets (demo data, fixtures), resolved without a request. */
export type DatasetRegistry = Record<string, () => FrameResult | Promise<FrameResult>>;

export interface LoaderOptions {
	client?: ResultsClient;
	datasets?: DatasetRegistry;
	ttlMs?: number;
	concurrency?: number;
	/** Rows (series) above which the result is flagged — replaces the silent 1000-row cut (A10). */
	maxSeries?: number;
}

interface Entry {
	promise: Promise<FrameResult>;
	controller: AbortController;
	waiting: number;
	settled: boolean;
	at: number;
}

const hash = (s: string) => {
	let h = 0x811c9dc5;
	for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
	return (h >>> 0).toString(36);
};

/** Normalised request key: what defines the request, nothing else. */
export function requestKey(source: Source, query: Query): string {
	const q = Object.fromEntries(
		DIMS.flatMap((d) => (query[d]?.length ? [[d, [...query[d]].sort()]] : []))
	);
	const s =
		source.kind === 'inline'
			? { kind: 'inline', format: source.format, data: hash(source.data) }
			: source;
	return JSON.stringify({ s, q }, (_k, v: unknown): unknown =>
		v && typeof v === 'object' && !Array.isArray(v)
			? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
			: v
	);
}

export const abortError = () => new DOMException('The request was aborted.', 'AbortError');

export function createLoader(options: LoaderOptions = {}) {
	const { ttlMs = 60_000, concurrency = 3, maxSeries = 2000 } = options;
	const cache = new Map<string, Entry>();
	let active = 0;
	const queue: (() => void)[] = [];

	const acquire = () =>
		new Promise<void>((resolve) => {
			if (active < concurrency) {
				active++;
				resolve();
			} else queue.push(() => (active++, resolve()));
		});
	const release = () => {
		active--;
		queue.shift()?.();
	};

	async function run(source: Source, query: Query, signal: AbortSignal): Promise<FrameResult> {
		switch (source.kind) {
			case 'dataset': {
				const make = options.datasets?.[source.id];
				if (!make) throw new Error(`Unknown dataset "${source.id}"`);
				return await make();
			}
			case 'inline':
				return fromRaw(source.data, source.format);
			case 'results':
			case 'upload': {
				if (!options.client) throw new Error('No results API client is configured');
				const payload: Record<string, string[]> = {};
				for (const d of DIMS) {
					// The API's name for model stays inside the API boundary (finding E5).
					if (query[d]?.length) payload[d === 'model' ? 'modelName' : d] = [...query[d]];
				}
				if (source.kind === 'results') {
					payload.workspace_code = [source.workspace];
					payload.study = [source.study];
				} else payload.upload_batch_id = [source.batchId];
				await acquire();
				try {
					return fromResultsApi(await options.client.fetchResults(payload, signal));
				} finally {
					release();
				}
			}
		}
	}

	/**
	 * Load a frame for (source, query). Dimension filters are applied to every source
	 * (an API applies them already; inline data needs them); years are left to transforms.
	 */
	function load(
		source: Source,
		query: Query,
		{ signal }: { signal?: AbortSignal } = {}
	): Promise<FrameResult> {
		if (signal?.aborted) return Promise.reject(abortError());
		const key = requestKey(source, query);
		let entry = cache.get(key);
		if (entry && entry.settled && Date.now() - entry.at > ttlMs) {
			cache.delete(key);
			entry = undefined;
		}
		if (!entry) {
			const controller = new AbortController();
			const created: Entry = {
				controller,
				waiting: 0,
				settled: false,
				at: Date.now(),
				promise: null!
			};
			created.promise = run(source, query, controller.signal)
				.then((result) => {
					const points = filterPoints(result.frame.points, { ...query, years: undefined });
					const frame = createFrame(points);
					const checks = [...result.checks];
					const series = new Set(
						points.map((p) => `${p.model}|${p.scenario}|${p.region}|${p.variable}|${p.unit}`)
					).size;
					if (series > maxSeries) {
						checks.push({
							level: 'caveat',
							title: `${series} series match this query`,
							detail: `Charts with more than ${maxSeries} series are hard to read; narrow the query or use the table.`
						});
					}
					if (!points.length) checks.push({ level: 'error', title: 'No data matches the query' });
					return { ...result, frame, checks };
				})
				.finally(() => {
					created.settled = true;
					created.at = Date.now();
				});
			created.promise.catch(() => cache.delete(key));
			cache.set(key, created);
			entry = created;
		}

		const shared = entry;
		shared.waiting++;
		return new Promise<FrameResult>((resolve, reject) => {
			let done = false;
			const onAbort = () => {
				if (done) return;
				done = true;
				shared.waiting--;
				if (shared.waiting === 0 && !shared.settled) {
					shared.controller.abort();
					cache.delete(key);
				}
				reject(abortError());
			};
			signal?.addEventListener('abort', onAbort, { once: true });
			shared.promise.then(
				(r) => {
					if (done) return;
					done = true;
					shared.waiting--;
					signal?.removeEventListener('abort', onAbort);
					resolve(r);
				},
				(e: unknown) => {
					if (done) return;
					done = true;
					shared.waiting--;
					signal?.removeEventListener('abort', onAbort);
					reject(e instanceof Error ? e : new Error(String(e)));
				}
			);
		});
	}

	return {
		load,
		requestKey,
		clear: () => cache.clear(),
		get size() {
			return cache.size;
		}
	};
}

export type Loader = ReturnType<typeof createLoader>;
