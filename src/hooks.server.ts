import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';

import { config } from '#lib/server/config.js';
import { needsRefresh, refresh } from '#lib/server/oidc.js';
import { hasSessionCookie, readSession, writeSession } from '#lib/server/session.js';

/** Pages that need a signed-in user. API routes answer 401 themselves. */
const PROTECTED_PREFIXES = ['/dashboard'];

/**
 * One place resolves the session for every request: decrypt the cookie, rotate the
 * access token when it is about to expire, and write the refreshed tokens back.
 * Run streams reconnect on every token expiry, so the rotation must persist.
 */
export const handle: Handle = async ({ event, resolve }) => {
	event.locals.session = null;

	if (config.authConfigured && hasSessionCookie(event.cookies)) {
		let session = await readSession(event.cookies);
		if (session && !session.error && needsRefresh(session)) {
			session = await refresh(session);
			await writeSession(event.cookies, session);
		}
		event.locals.session = session;
	}

	const { pathname, search } = event.url;
	const isProtected = PROTECTED_PREFIXES.some(
		(prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
	);
	if (isProtected && (!event.locals.session || event.locals.session.error)) {
		redirect(303, `/sign-in?callbackUrl=${encodeURIComponent(pathname + search)}`);
	}

	return resolve(event);
};
