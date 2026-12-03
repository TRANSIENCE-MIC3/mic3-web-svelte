import { createFrame } from '../frame/frame.js';
import { DIMS, type Check, type Dim, type FrameResult, type IamcPoint } from '../frame/types.js';

/**
 * Source adapters (blueprint §7.3). Each one turns a source's shape into the canonical
 * long frame and reports every repair it made as a `Check`, so data fixes are visible.
 *
 *   fromResultsApi  IAM PARIS `/results` rows: { modelName, …, years: {2020: v} | "json" }
 *   fromIamcWide    Model, Scenario, Region, Variable, Unit, 2020, 2025, …   (CSV / XLSX)
 *   fromIamcLong    model, scenario, region, variable, unit, year, value     (pyam export)
 *   fromRaw         a pasted JSON or CSV text in any of the above
 */

const YEAR = /^\d{4}$/;

/** A cell as text: strings as-is, numbers and booleans printed, anything else empty. */
const str = (v: unknown): string =>
	typeof v === 'string' ? v : typeof v === 'number' || typeof v === 'boolean' ? String(v) : '';

function num(v: unknown): number | null {
	if (v === null || v === undefined || v === '') return null;
	const n = typeof v === 'number' ? v : Number(str(v).trim());
	return Number.isFinite(n) ? n : null;
}

/** Case- and spacing-insensitive header lookup ("Model", "MODEL", "modelName"). */
function headerMap(keys: string[]): Partial<Record<Dim | 'year' | 'value', string>> {
	const aliases: Record<Dim | 'year' | 'value', string[]> = {
		model: ['model', 'modelname', 'model_name'],
		scenario: ['scenario'],
		region: ['region'],
		variable: ['variable'],
		unit: ['unit'],
		year: ['year', 'years', 'time'],
		value: ['value']
	};
	const out: Partial<Record<Dim | 'year' | 'value', string>> = {};
	for (const key of keys) {
		const norm = key.toLowerCase().replace(/[\s-]/g, '');
		for (const [field, names] of Object.entries(aliases)) {
			if (names.includes(norm) && !(field in out)) out[field as Dim] = key;
		}
	}
	return out;
}

const extraMeta = (row: Record<string, unknown>, used: Set<string>) => {
	const meta: Record<string, unknown> = {};
	for (const [k, v] of Object.entries(row)) if (!used.has(k) && !YEAR.test(k)) meta[k] = v;
	return Object.keys(meta).length ? meta : undefined;
};

function missingDims(map: Partial<Record<string, string>>): Dim[] {
	return DIMS.filter((d) => !map[d]);
}

/**
 * IAM PARIS results API. Fixes: `modelName → model`; `years` parsed when it arrives as a
 * JSON string; zero padding past a model's horizon becomes `null` (finding A2) — only
 * zeros *after* the model's last non-zero year, never a real zero inside its horizon.
 */
export function fromResultsApi(rows: readonly Record<string, unknown>[]): FrameResult {
	const checks: Check[] = [];
	let parsedYears = 0;
	const parsed = rows.map((row) => {
		let years = row.years;
		if (typeof years === 'string') {
			parsedYears++;
			try {
				years = JSON.parse(years);
			} catch {
				years = {};
			}
		}
		return { row, years: (years ?? {}) as Record<string, unknown> };
	});
	if (parsedYears) {
		checks.push({ level: 'fixed', title: `Parsed years for ${parsedYears} rows sent as text` });
	}

	// A model's horizon: the last year in which any of its rows is non-zero.
	const horizon = new Map<string, number>();
	for (const { row, years } of parsed) {
		const model = str(row.modelName ?? row.model ?? '');
		for (const [y, v] of Object.entries(years)) {
			const n = num(v);
			if (YEAR.test(y) && n !== null && n !== 0) {
				horizon.set(model, Math.max(horizon.get(model) ?? -Infinity, Number(y)));
			}
		}
	}

	let padded = 0;
	const points: IamcPoint[] = [];
	const used = new Set(['modelName', 'model', 'scenario', 'region', 'variable', 'unit', 'years']);
	for (const { row, years } of parsed) {
		const model = str(row.modelName ?? row.model ?? '');
		const meta = extraMeta(row, used);
		for (const [y, v] of Object.entries(years)) {
			if (!YEAR.test(y)) continue;
			const year = Number(y);
			let value = num(v);
			if (value === 0 && year > (horizon.get(model) ?? Infinity)) {
				value = null;
				padded++;
			}
			points.push({
				model,
				scenario: str(row.scenario ?? ''),
				region: str(row.region ?? ''),
				variable: str(row.variable ?? ''),
				unit: str(row.unit ?? ''),
				year,
				value,
				...(meta ? { meta } : {})
			});
		}
	}
	if (padded) {
		checks.push({
			level: 'fixed',
			title: `Treated ${padded} zero values past a model's horizon as missing`,
			detail:
				"The results API pads years beyond a model's last reported year with 0. Zeros inside a model's horizon are kept."
		});
	}
	return { frame: createFrame(points), checks };
}

/** IAMC wide table: identity columns plus one column per year. */
export function fromIamcWide(rows: readonly Record<string, unknown>[]): FrameResult {
	const checks: Check[] = [];
	if (!rows.length) return { frame: createFrame([]), checks };
	const map = headerMap(Object.keys(rows[0]));
	const missing = missingDims(map);
	if (missing.length) {
		checks.push({
			level: missing.includes('variable') ? 'error' : 'caveat',
			title: `Missing column${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}`,
			detail: missing.includes('variable') ? undefined : 'Filled with an empty value.'
		});
	}
	const yearCols = Object.keys(rows[0]).filter((k) => YEAR.test(k.trim()));
	if (!yearCols.length) checks.push({ level: 'error', title: 'No year columns found' });
	const used = new Set(Object.values(map));
	let unparsable = 0;
	const points: IamcPoint[] = [];
	for (const row of rows) {
		const meta = extraMeta(row, used);
		for (const col of yearCols) {
			const raw = row[col];
			const value = num(raw);
			if (value === null && raw !== null && raw !== undefined && str(raw).trim() !== '') {
				unparsable++;
			}
			points.push({
				model: str(row[map.model ?? ''] ?? ''),
				scenario: str(row[map.scenario ?? ''] ?? ''),
				region: str(row[map.region ?? ''] ?? ''),
				variable: str(row[map.variable ?? ''] ?? ''),
				unit: str(row[map.unit ?? ''] ?? ''),
				year: Number(col.trim()),
				value,
				...(meta ? { meta } : {})
			});
		}
	}
	if (unparsable) {
		checks.push({ level: 'caveat', title: `${unparsable} non-numeric values read as missing` });
	}
	return { frame: createFrame(points), checks };
}

/** IAMC long table: one row per observation. */
export function fromIamcLong(rows: readonly Record<string, unknown>[]): FrameResult {
	const checks: Check[] = [];
	if (!rows.length) return { frame: createFrame([]), checks };
	const map = headerMap(Object.keys(rows[0]));
	const missing = missingDims(map);
	if (missing.length) {
		checks.push({ level: 'caveat', title: `Missing column(s): ${missing.join(', ')}` });
	}
	if (!map.year || !map.value) {
		return {
			frame: createFrame([]),
			checks: [...checks, { level: 'error', title: 'A long table needs year and value columns' }]
		};
	}
	const used = new Set(Object.values(map));
	let dropped = 0;
	const points: IamcPoint[] = [];
	for (const row of rows) {
		const year = num(row[map.year]);
		if (year === null || !Number.isInteger(year)) {
			dropped++;
			continue;
		}
		const meta = extraMeta(row, used);
		points.push({
			model: str(row[map.model ?? ''] ?? ''),
			scenario: str(row[map.scenario ?? ''] ?? ''),
			region: str(row[map.region ?? ''] ?? ''),
			variable: str(row[map.variable ?? ''] ?? ''),
			unit: str(row[map.unit ?? ''] ?? ''),
			year,
			value: num(row[map.value]),
			...(meta ? { meta } : {})
		});
	}
	if (dropped) checks.push({ level: 'caveat', title: `Dropped ${dropped} rows without a year` });
	return { frame: createFrame(points), checks };
}

/** RFC 4180 CSV, first row = header. Lines starting with `#` are comments. */
export function parseCsv(text: string): Record<string, string>[] {
	const records: string[][] = [];
	let field = '';
	let record: string[] = [];
	let quoted = false;
	const src = text.replace(/^\uFEFF/, '');
	for (let i = 0; i < src.length; i++) {
		const c = src[i];
		if (quoted) {
			if (c === '"' && src[i + 1] === '"') {
				field += '"';
				i++;
			} else if (c === '"') quoted = false;
			else field += c;
		} else if (c === '"') quoted = true;
		else if (c === ',' || c === ';' || c === '\t') {
			record.push(field);
			field = '';
		} else if (c === '\n' || c === '\r') {
			if (c === '\r' && src[i + 1] === '\n') i++;
			record.push(field);
			records.push(record);
			record = [];
			field = '';
		} else field += c;
	}
	if (field || record.length) {
		record.push(field);
		records.push(record);
	}
	const rows = records.filter((r) => r.some((v) => v.trim()) && !r[0]?.trim().startsWith('#'));
	const [header, ...body] = rows;
	if (!header) return [];
	return body.map((r) => Object.fromEntries(header.map((h, i) => [h.trim(), r[i] ?? ''])));
}

export type InlineFormat = 'auto' | 'iamc-wide' | 'iamc-long' | 'results-json' | 'csv';

/** Detect the shape of pasted JSON / CSV and route it to the right adapter. */
export function fromRaw(text: string, format: InlineFormat = 'auto'): FrameResult {
	const trimmed = text.trim();
	if (!trimmed) return { frame: createFrame([]), checks: [{ level: 'error', title: 'No data' }] };

	let rows: Record<string, unknown>[];
	if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
		try {
			const json: unknown = JSON.parse(trimmed);
			const data = (json as { data?: unknown } | null)?.data;
			rows = (Array.isArray(json) ? json : Array.isArray(data) ? data : [json]) as Record<
				string,
				unknown
			>[];
		} catch (e) {
			return {
				frame: createFrame([]),
				checks: [{ level: 'error', title: 'Invalid JSON', detail: (e as Error).message }]
			};
		}
	} else {
		rows = parseCsv(trimmed);
	}
	if (!rows.length || typeof rows[0] !== 'object' || rows[0] === null) {
		return { frame: createFrame([]), checks: [{ level: 'error', title: 'No rows found' }] };
	}

	const keys = Object.keys(rows[0]);
	const resolved =
		format !== 'auto' && format !== 'csv'
			? format
			: 'years' in rows[0] && typeof rows[0].years !== 'number'
				? 'results-json'
				: keys.some((k) => YEAR.test(k.trim()))
					? 'iamc-wide'
					: 'iamc-long';
	const result =
		resolved === 'results-json'
			? fromResultsApi(rows)
			: resolved === 'iamc-wide'
				? fromIamcWide(rows)
				: fromIamcLong(rows);
	return {
		...result,
		checks: [
			{ level: 'info', title: `Read as ${resolved.replace('-', ' ')} (${rows.length} rows)` },
			...result.checks
		]
	};
}
