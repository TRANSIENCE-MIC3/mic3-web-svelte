/**
 * Client-safe contract for mic3-api's models and runs, plus the pure helpers the
 * run console needs. Shapes mirror `api/routes/models.py` and `api/schemas/runs.py`.
 */

export type ParameterSchema = {
	required?: string[];
	properties?: Record<string, { type?: string; enum?: unknown[]; default?: unknown }>;
	[key: string]: unknown;
};

/** The API lists a model's releases oldest first. */
export type ModelRelease = { id: string; image_digest: string; parameters: ParameterSchema };
export type Model = { id: string; display_name: string; releases: ModelRelease[] };

export type RunStatus = 'queued' | 'running' | 'succeeded' | 'failed';

export type Run = {
	id: string;
	model_release_id: string;
	parameters: Record<string, unknown>;
	status: RunStatus;
	/** Absent on a just-submitted run: `POST /runs` returns identity and status only. */
	created_at?: string;
	accepted_at?: string | null;
	dispatch_started_at?: string | null;
	finished_at?: string | null;
	failure_code?: string | null;
	/** Present on stream events, absent on `GET /runs` summaries. */
	artifacts?: { name: string; size_bytes: number }[];
};

/** A starting point for the JSON field, built from the release's required properties. */
export function defaultParameters(schema: ParameterSchema): Record<string, unknown> {
	return Object.fromEntries(
		(schema.required ?? []).map((name) => {
			const property = schema.properties?.[name];
			return [name, property?.default ?? property?.enum?.[0] ?? null];
		})
	);
}

/** Only checks that the text is a JSON object; the API owns validating its contents. */
export function parseParameters(
	text: string
): { value: Record<string, unknown> } | { error: string } {
	let value: unknown;
	try {
		value = JSON.parse(text);
	} catch (error) {
		return { error: error instanceof Error ? error.message : 'Invalid JSON.' };
	}
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		return { error: 'Parameters must be a JSON object.' };
	}
	return { value: value as Record<string, unknown> };
}

/** Newest first. Incoming fields win, but a summary never erases known artifacts. */
export function mergeRuns(current: Run[], incoming: Run[]): Run[] {
	const byId = new Map(current.map((run) => [run.id, run]));
	for (const run of incoming) byId.set(run.id, { ...byId.get(run.id), ...run });
	// A submitted run has no timestamp until its first event, and is the newest by definition.
	const time = (run: Run) => (run.created_at ? Date.parse(run.created_at) : Infinity);
	return [...byId.values()].sort((a, b) => {
		const [x, y] = [time(a), time(b)];
		return x === y ? 0 : y > x ? 1 : -1;
	});
}

/** The stream can report a run before its submission response arrives; don't regress it. */
export function addSubmitted(current: Run[], run: Run): Run[] {
	return current.some((known) => known.id === run.id) ? current : mergeRuns(current, [run]);
}

/** `name:tag@sha256:…` becomes `tag · digest`; untagged images show the short digest alone. */
export function releaseLabel(imageDigest: string): string {
	const [name, digest = ''] = imageDigest.split('@sha256:');
	const tag = name.split('/').at(-1)?.split(':')[1];
	return [tag, digest.slice(0, 12)].filter(Boolean).join(' · ');
}

/** FastAPI `detail` is a string for application errors and a list for schema errors. */
export function errorDetail(body: unknown, fallback: string): string {
	const detail = (body as { detail?: unknown } | null)?.detail;
	if (typeof detail === 'string') return detail;
	if (Array.isArray(detail)) {
		return detail
			.map(
				(d: { loc?: unknown[]; msg?: string }) =>
					`${d.loc?.slice(1).join('.') ?? ''}: ${d.msg ?? ''}`
			)
			.join('; ');
	}
	return fallback;
}
