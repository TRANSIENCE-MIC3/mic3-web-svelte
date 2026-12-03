import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * Server-side environment contract (SvelteKit 3: read through `$app/env/private`).
 *
 * Everything auth-related is optional at startup so the public pages (landing, models,
 * the illustrative workflow replay) run on a machine with no Keycloak. Code
 * that needs a value calls `required()` in `#lib/server/config.ts`, which fails at
 * request time with a readable message — the same behaviour as the Next.js env getters.
 */
const optional = (value: string | undefined) => value?.trim() || undefined;

export const variables = defineEnvVars({
	OIDC_ISSUER_URL: {
		description: 'Keycloak realm URL, including the realm: https://<host>/realms/<realm>',
		schema: (value) => optional(value)?.replace(/\/$/, '')
	},
	OIDC_CLIENT_ID: {
		description: 'Public client id registered in the realm.',
		schema: optional
	},
	OIDC_CLIENT_SECRET: {
		description: 'Empty for a public client. Set only if the realm client is confidential.',
		schema: optional
	},
	AUTH_SECRET: {
		description: "Encrypts this app's own session cookie. Unrelated to Keycloak.",
		schema: optional
	},
	MIC3_API_URL: {
		description: 'Base URL of the mic3-api FastAPI control plane.',
		schema: (value) => (optional(value) ?? 'http://localhost:8000').replace(/\/$/, '')
	}
});
