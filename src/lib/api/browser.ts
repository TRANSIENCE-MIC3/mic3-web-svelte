import { errorDetail } from '#lib/runs.js';

export class RequestError extends Error {
	constructor(
		readonly status: number,
		message: string
	) {
		super(message);
		this.name = 'RequestError';
	}
}

/** Browser call to mic3-api through the BFF proxy, which attaches the bearer token. */
export async function browserFetch<T>(path: string, init?: RequestInit): Promise<T> {
	const response = await fetch(`/api/mic3${path}`, { ...init, cache: 'no-store' });
	const body: unknown = await response.json().catch(() => null);
	if (!response.ok) {
		throw new RequestError(
			response.status,
			errorDetail(body, `The API responded ${response.status}.`)
		);
	}
	return body as T;
}
