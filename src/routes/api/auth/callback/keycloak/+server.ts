import { redirect } from '@sveltejs/kit';
import * as client from 'openid-client';

import { oidc, tokenSet } from '#lib/server/oidc.js';
import { takeFlow, writeSession } from '#lib/server/session.js';
import type { RequestHandler } from './$types';

/**
 * Same path Auth.js used in mic3-web, so the realm's registered redirect URI
 * (`/api/auth/callback/keycloak`) keeps working without a Keycloak change.
 */
export const GET: RequestHandler = async ({ url, cookies }) => {
	const providerError = url.searchParams.get('error');
	if (providerError) {
		redirect(
			303,
			`/auth-error?error=${providerError === 'access_denied' ? 'AccessDenied' : 'Callback'}`
		);
	}

	const flow = await takeFlow(cookies);
	if (!flow) redirect(303, '/auth-error?error=Verification');

	try {
		const response = await client.authorizationCodeGrant(await oidc(), url, {
			pkceCodeVerifier: flow.verifier,
			expectedState: flow.state,
			expectedNonce: flow.nonce,
			idTokenExpected: true
		});
		const claims = response.claims();
		await writeSession(cookies, {
			...tokenSet(response),
			user: {
				id: claims?.sub ?? '',
				name: typeof claims?.name === 'string' ? claims.name : null,
				email: typeof claims?.email === 'string' ? claims.email : null,
				image: typeof claims?.picture === 'string' ? claims.picture : null
			}
		});
	} catch (error) {
		console.error('[auth] code exchange failed:', error);
		redirect(303, '/auth-error?error=Callback');
	}

	redirect(303, flow.callbackUrl);
};
