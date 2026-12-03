import { redirect } from '@sveltejs/kit';
import * as client from 'openid-client';

import { config } from '#lib/server/config.js';
import { oidc } from '#lib/server/oidc.js';
import { clearSession } from '#lib/server/session.js';
import type { RequestHandler } from './$types';

/**
 * Clearing the local cookie alone leaves the Keycloak SSO session alive and the next
 * sign-in silently re-authenticates, which looks like sign-out being broken. So this is
 * an RP-initiated logout. POST only, so link prefetching can never sign anyone out.
 */
export const POST: RequestHandler = async ({ url, cookies, locals }) => {
	const home = new URL('/', url.origin).toString();
	// Read the id_token before the local session is destroyed.
	const idToken = locals.session?.idToken;
	clearSession(cookies);

	let target = home;
	try {
		const configuration = await oidc();
		if (configuration.serverMetadata().end_session_endpoint) {
			target = client
				.buildEndSessionUrl(configuration, {
					post_logout_redirect_uri: home,
					// Keycloak needs one of these to honour the post-logout redirect.
					...(idToken ? { id_token_hint: idToken } : { client_id: config.oidcClientId })
				})
				.toString();
		}
	} catch (error) {
		// Local sign-out already happened; don't strand the user on an error page.
		console.error('[auth] could not resolve end_session_endpoint:', error);
	}
	// SvelteKit 3 only redirects off-site to explicitly allowed origins.
	redirect(303, target, { external: [new URL(target).origin] });
};
