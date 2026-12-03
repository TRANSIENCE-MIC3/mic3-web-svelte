import { redirect } from '@sveltejs/kit';
import * as client from 'openid-client';

import { oidc } from '#lib/server/oidc.js';
import { safeCallbackUrl } from '#lib/server/safe-redirect.js';
import { writeFlow } from '#lib/server/session.js';
import type { RequestHandler } from './$types';

/**
 * Starts the Authorization Code + PKCE flow. `?idp=<alias>` forwards `kc_idp_hint`, so a
 * "Continue with Google" button is this same route — Keycloak brokers, and the token
 * contract mic3-api validates does not change.
 */
export const GET: RequestHandler = async ({ url, cookies }) => {
	let authorizationUrl: URL;
	try {
		const configuration = await oidc();
		const verifier = client.randomPKCECodeVerifier();
		const state = client.randomState();
		const nonce = client.randomNonce();
		await writeFlow(cookies, {
			verifier,
			state,
			nonce,
			callbackUrl: safeCallbackUrl(url.searchParams.get('callbackUrl'))
		});

		const params: Record<string, string> = {
			redirect_uri: new URL('/api/auth/callback/keycloak', url.origin).toString(),
			scope: 'openid profile email',
			code_challenge: await client.calculatePKCECodeChallenge(verifier),
			code_challenge_method: 'S256',
			state,
			nonce
		};
		const idp = url.searchParams.get('idp');
		if (idp) params.kc_idp_hint = idp;
		authorizationUrl = client.buildAuthorizationUrl(configuration, params);
	} catch (error) {
		console.error('[auth] could not start sign-in:', error);
		redirect(303, '/auth-error?error=Configuration');
	}
	// SvelteKit 3 only redirects off-site to explicitly allowed origins.
	redirect(303, authorizationUrl, { external: [authorizationUrl.origin] });
};
