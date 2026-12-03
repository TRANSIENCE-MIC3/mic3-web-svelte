import { json } from '@sveltejs/kit';

import { config } from '#lib/server/config.js';
import type { RequestHandler } from './$types';

/**
 * Backend-for-frontend proxy to the mic3-api control plane.
 *
 * The browser calls `/api/mic3/<path>` and never holds an access token: it is attached
 * here from the encrypted httpOnly session, which `hooks.server.ts` has already
 * refreshed if needed. No CORS configuration is needed on FastAPI.
 */

const STRIPPED_REQUEST_HEADERS = new Set([
	// Hop-by-hop headers must not be forwarded.
	'connection',
	'keep-alive',
	'proxy-authenticate',
	'proxy-authorization',
	'te',
	'trailer',
	'transfer-encoding',
	'upgrade',
	// Recomputed by fetch for the upstream request.
	'host',
	'content-length',
	// Never forward the caller's own credentials to the API.
	'authorization',
	'cookie'
]);

const STRIPPED_RESPONSE_HEADERS = new Set([
	'connection',
	'keep-alive',
	'transfer-encoding',
	'content-encoding',
	'content-length',
	'set-cookie'
]);

/** `fallback` handles every method: GET, POST, PUT, PATCH, DELETE… */
export const fallback: RequestHandler = async ({ request, params, url, locals }) => {
	const session = locals.session;
	if (!session || session.error || !session.accessToken) {
		return json({ detail: 'Not authenticated.' }, { status: 401 });
	}

	const target = new URL(
		`${config.apiUrl}/${params.path.split('/').map(encodeURIComponent).join('/')}`
	);
	target.search = url.search;

	const headers = new Headers();
	request.headers.forEach((value, key) => {
		if (!STRIPPED_REQUEST_HEADERS.has(key.toLowerCase())) headers.set(key, value);
	});
	headers.set('Authorization', `Bearer ${session.accessToken}`);

	const hasBody = request.method !== 'GET' && request.method !== 'HEAD';

	let upstream: Response;
	try {
		upstream = await fetch(target, {
			method: request.method,
			headers,
			body: hasBody ? request.body : undefined,
			// Streaming an unbuffered request body requires an explicit duplex mode.
			...(hasBody ? { duplex: 'half' } : {}),
			redirect: 'manual',
			// Ends the upstream event stream with the browser's; the API caps open streams.
			signal: request.signal
		});
	} catch (error) {
		return json(
			{
				detail: `Could not reach mic3-api at ${config.apiUrl}.`,
				cause: error instanceof Error ? error.message : String(error)
			},
			{ status: 502 }
		);
	}

	const responseHeaders = new Headers();
	upstream.headers.forEach((value, key) => {
		if (!STRIPPED_RESPONSE_HEADERS.has(key.toLowerCase())) responseHeaders.set(key, value);
	});

	return new Response(upstream.body, {
		status: upstream.status,
		statusText: upstream.statusText,
		headers: responseHeaders
	});
};
