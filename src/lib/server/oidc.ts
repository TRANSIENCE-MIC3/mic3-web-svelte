import * as client from 'openid-client';

import { config } from './config.js';
import type { StoredSession, TokenSet } from './session.js';

/**
 * Keycloak (or any OIDC provider) through discovery, so the code stays
 * provider-independent — the PRD keeps a direct EOSC OIDC integration possible.
 */

let cached: { key: string; config: Promise<client.Configuration> } | undefined;

export function oidc(): Promise<client.Configuration> {
	const issuer = config.oidcIssuerUrl;
	const clientId = config.oidcClientId;
	const secret = config.oidcClientSecret;
	const key = `${issuer}|${clientId}|${secret ? 'confidential' : 'public'}`;

	if (cached?.key !== key) {
		const url = new URL(issuer);
		const promise = client
			.discovery(
				url,
				clientId,
				undefined,
				// Public client: PKCE proves the code exchange, no secret is sent.
				secret ? client.ClientSecretPost(secret) : client.None(),
				// A local Keycloak on http:// is normal in development.
				url.protocol === 'http:' ? { execute: [client.allowInsecureRequests] } : undefined
			)
			.catch((error: unknown) => {
				// Don't memoize a failure: the realm may simply not be up yet.
				cached = undefined;
				throw error;
			});
		cached = { key, config: promise };
	}
	return cached.config;
}

/** Refresh a little early so an in-flight request doesn't race the expiry. */
const EXPIRY_SKEW_SECONDS = 30;

export function tokenSet(
	response: client.TokenEndpointResponse,
	previous?: Partial<TokenSet>
): TokenSet {
	return {
		accessToken: response.access_token,
		refreshToken: response.refresh_token ?? previous?.refreshToken,
		idToken: response.id_token ?? previous?.idToken,
		expiresAt: Math.floor(Date.now() / 1000) + Number(response.expires_in ?? 300)
	};
}

export function needsRefresh(session: StoredSession) {
	return Date.now() >= (session.expiresAt - EXPIRY_SKEW_SECONDS) * 1000;
}

/**
 * Refresh-token rotation. Failure is state, not an exception: a revoked or idle
 * session is a normal outcome and should send the user to sign-in.
 */
export async function refresh(session: StoredSession): Promise<StoredSession> {
	if (!session.refreshToken) return { ...session, error: 'RefreshTokenError' };
	try {
		const response = await client.refreshTokenGrant(await oidc(), session.refreshToken);
		return { ...session, ...tokenSet(response, session), error: undefined };
	} catch (error) {
		console.error('[auth] refresh_token grant failed:', error);
		return { ...session, error: 'RefreshTokenError' };
	}
}
