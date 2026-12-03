import type { Cookies } from '@sveltejs/kit';
import { EncryptJWT, jwtDecrypt } from 'jose';

import { config } from './config.js';

/**
 * The session lives in an encrypted (JWE, dir + A256GCM) httpOnly cookie, the same
 * model Auth.js used in mic3-web: no server-side store, tokens never reach client JS.
 *
 * Keycloak tokens together exceed the ~4 KB cookie limit, so the value is split into
 * numbered chunks (`mic3.session.0`, `.1`, …), like Auth.js does.
 */

export type TokenSet = {
	accessToken: string;
	refreshToken?: string;
	idToken?: string;
	/** Access-token expiry, seconds since epoch. */
	expiresAt: number;
};

export type StoredSession = TokenSet & {
	user: { id: string; name: string | null; email: string | null; image: string | null };
	error?: 'RefreshTokenError';
};

/** Everything the UI may know. Token-free, so it is safe in page data. */
export type PublicSession = { user: StoredSession['user'] };

const SESSION_COOKIE = 'mic3.session';
const FLOW_COOKIE = 'mic3.oidc-flow';
const CHUNK_SIZE = 3800;
const MAX_CHUNKS = 8;
/** Matches Keycloak's default SSO max; refresh failure ends the session sooner. */
const SESSION_MAX_AGE = 60 * 60 * 10;

let keyCache: { secret: string; key: Uint8Array } | undefined;

async function key(): Promise<Uint8Array> {
	const secret = config.authSecret;
	if (keyCache?.secret !== secret) {
		const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
		keyCache = { secret, key: new Uint8Array(digest) };
	}
	return keyCache.key;
}

async function seal(payload: Record<string, unknown>, maxAge: number): Promise<string> {
	return new EncryptJWT(payload)
		.setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
		.setIssuedAt()
		.setExpirationTime(`${maxAge}s`)
		.encrypt(await key());
}

async function open<T>(token: string): Promise<T | null> {
	try {
		const { payload } = await jwtDecrypt(token, await key());
		return payload as T;
	} catch {
		return null;
	}
}

const cookieOptions = (maxAge: number) =>
	({ path: '/', httpOnly: true, sameSite: 'lax', maxAge }) as const;

export async function readSession(cookies: Cookies): Promise<StoredSession | null> {
	let value = '';
	for (let i = 0; i < MAX_CHUNKS; i++) {
		const chunk = cookies.get(`${SESSION_COOKIE}.${i}`);
		if (chunk === undefined) break;
		value += chunk;
	}
	return value ? open<StoredSession>(value) : null;
}

export async function writeSession(cookies: Cookies, session: StoredSession) {
	const value = await seal(session, SESSION_MAX_AGE);
	const chunks = value.match(new RegExp(`.{1,${CHUNK_SIZE}}`, 'g')) ?? [];
	if (chunks.length > MAX_CHUNKS) throw new Error('Session is too large for cookies.');
	chunks.forEach((chunk, i) =>
		cookies.set(`${SESSION_COOKIE}.${i}`, chunk, cookieOptions(SESSION_MAX_AGE))
	);
	for (let i = chunks.length; i < MAX_CHUNKS; i++) {
		if (cookies.get(`${SESSION_COOKIE}.${i}`) !== undefined) {
			cookies.delete(`${SESSION_COOKIE}.${i}`, { path: '/' });
		}
	}
}

export function clearSession(cookies: Cookies) {
	for (let i = 0; i < MAX_CHUNKS; i++) {
		if (cookies.get(`${SESSION_COOKIE}.${i}`) !== undefined) {
			cookies.delete(`${SESSION_COOKIE}.${i}`, { path: '/' });
		}
	}
}

export function hasSessionCookie(cookies: Cookies) {
	return cookies.get(`${SESSION_COOKIE}.0`) !== undefined;
}

/** PKCE verifier, state and nonce for one sign-in round trip. */
export type FlowState = { verifier: string; state: string; nonce: string; callbackUrl: string };

export async function writeFlow(cookies: Cookies, flow: FlowState) {
	cookies.set(FLOW_COOKIE, await seal(flow, 600), cookieOptions(600));
}

export async function takeFlow(cookies: Cookies): Promise<FlowState | null> {
	const value = cookies.get(FLOW_COOKIE);
	cookies.delete(FLOW_COOKIE, { path: '/' });
	return value ? open<FlowState>(value) : null;
}

export function toPublic(session: StoredSession | null): PublicSession | null {
	if (!session || session.error) return null;
	return { user: session.user };
}
