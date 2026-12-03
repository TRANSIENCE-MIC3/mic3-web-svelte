import {
	AUTH_SECRET,
	MIC3_API_URL,
	OIDC_CLIENT_ID,
	OIDC_CLIENT_SECRET,
	OIDC_ISSUER_URL
} from '$app/env/private';

function required(name: string, value: string | undefined): string {
	if (!value) {
		throw new Error(
			`Missing environment variable ${name}. Copy .env.example to .env and fill it in.`
		);
	}
	return value;
}

/** Read lazily so a missing variable surfaces at request time, not at import. */
export const config = {
	get oidcIssuerUrl() {
		return required('OIDC_ISSUER_URL', OIDC_ISSUER_URL);
	},
	get oidcClientId() {
		return required('OIDC_CLIENT_ID', OIDC_CLIENT_ID);
	},
	get oidcClientSecret() {
		return OIDC_CLIENT_SECRET ?? '';
	},
	get authSecret() {
		return required('AUTH_SECRET', AUTH_SECRET);
	},
	get apiUrl() {
		return MIC3_API_URL;
	},
	/** False when sign-in cannot work at all; the hook then skips session handling. */
	get authConfigured() {
		return Boolean(OIDC_ISSUER_URL && OIDC_CLIENT_ID && AUTH_SECRET);
	}
};
