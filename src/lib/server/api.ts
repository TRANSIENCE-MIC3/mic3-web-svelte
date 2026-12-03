import { config } from './config.js';
import type { StoredSession } from './session.js';

export class ApiError extends Error {
	/** 0 means the request never reached mic3-api. */
	readonly status: number;
	readonly body: string;

	constructor(status: number, body: string, message: string) {
		super(message);
		this.name = 'ApiError';
		this.status = status;
		this.body = body;
	}

	get isUnauthorized() {
		return this.status === 401 || this.status === 403;
	}

	get isUnreachable() {
		return this.status === 0;
	}
}

/**
 * Server-side call to mic3-api with the caller's bearer token (pass `locals.session`).
 * Nothing is cached: run status and artifacts change underneath us, and PostgreSQL —
 * not this app — is authoritative.
 */
export async function mic3Fetch<T>(
	session: StoredSession | null,
	path: string,
	init: RequestInit = {}
): Promise<T> {
	if (!session || session.error) throw new ApiError(401, '', 'Not authenticated.');

	const url = `${config.apiUrl}${path.startsWith('/') ? path : `/${path}`}`;
	const headers = new Headers(init.headers);
	headers.set('Authorization', `Bearer ${session.accessToken}`);
	headers.set('Accept', 'application/json');

	let response: Response;
	try {
		response = await fetch(url, { ...init, headers });
	} catch (error) {
		throw new ApiError(
			0,
			'',
			`Could not reach mic3-api at ${config.apiUrl}. Is the API running? (${
				error instanceof Error ? error.message : String(error)
			})`
		);
	}

	if (!response.ok) {
		const body = await response.text().catch(() => '');
		throw new ApiError(
			response.status,
			body,
			`mic3-api responded ${response.status} ${response.statusText} for ${path}`
		);
	}
	if (response.status === 204) return undefined as T;
	return (await response.json()) as T;
}

/** Shape of `GET /users/me`. */
export type Mic3User = {
	id?: string;
	sub?: string;
	email?: string;
	name?: string;
	preferred_username?: string;
	roles?: string[];
	[key: string]: unknown;
};
