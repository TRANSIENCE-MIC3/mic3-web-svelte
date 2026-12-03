# mic3-web-svelte

The browser-facing half of the MIC3 platform, rebuilt from `mic3-web` (Next.js 16 / React 19) on:

- **SvelteKit 3 · Svelte 5** (runes), adapter-node
- **Tailwind 4 · shadcn-svelte** (nova style), using the Transition Atlas palette
- **LayerChart 2**, under a shared IAMC chart engine (`src/lib/charts`, see
  [docs/chart-engine-plan.md](docs/chart-engine-plan.md))
- **openid-client + jose** for Keycloak OIDC (Auth.js has no SvelteKit 3 adapter)

`mic3-api` is an OIDC resource server. This app runs the Keycloak redirect flow, keeps the session
in an encrypted httpOnly cookie, and adds `Authorization: Bearer` to every API call server-side.

## Getting started

```sh
cp .env.example .env   # fill in the values
npm install
npm run dev            # http://localhost:3000
```

| Variable             | Notes                                                            |
| -------------------- | ---------------------------------------------------------------- |
| `OIDC_ISSUER_URL`    | Realm URL including the realm. Endpoints are discovered from it. |
| `OIDC_CLIENT_ID`     | Public client id.                                                |
| `OIDC_CLIENT_SECRET` | Leave empty for a public client.                                 |
| `AUTH_SECRET`        | Encrypts this app's session cookie (`openssl rand -base64 32`).  |
| `MIC3_API_URL`       | FastAPI control plane. Defaults to `http://localhost:8000`.      |

The public pages (landing, models, the illustrative workflow replay) run without any of
these. Sign-in reports a readable configuration error until the variables are set.

**The Keycloak client needs no changes**: the callback is still `/api/auth/callback/keycloak`
and the dev port is still 3000.

## What is ported

| mic3-web                                                | Here                                                                                                                              |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Landing with the three.js scroll hero                   | Replaced by a static, full-width model map; selecting a model swaps the intro copy for its question and exchanges (`Hero.svelte`) |
| Model catalogue and detail (URL filters, hash tabs)     | `src/routes/models/**`                                                                                                            |
| Workflow replay (visitors) / run console (signed in)    | `src/routes/workflows`, `WorkflowWorkspace.svelte`, `RunConsole.svelte`                                                           |
| Results explorer, About section                         | Removed for now                                                                                                                   |
| (new)                                                   | IAMC chart engine (`src/lib/charts`): gallery at `/showcase`, full-screen maker at `/maker`                                       |
| Auth.js Keycloak, refresh rotation, federated logout    | `hooks.server.ts`, `src/lib/server/*`, `src/routes/api/auth/*`                                                                    |
| BFF proxy `/api/mic3/*` (including SSE)                 | `src/routes/api/mic3/[...path]/+server.ts`                                                                                        |
| Dashboard (`/users/me`), sign-in, auth-error, `/health` | same paths                                                                                                                        |
| node:test suites                                        | vitest (`*.spec.ts`), plus engine tests                                                                                           |

## Scripts

```sh
npm run dev | build | preview | check | lint | test
```

## Not done yet

- CI/CD workflows and OKD templates have not been copied from mic3-web (the Dockerfile is updated).
- Sign-in has not been tested end to end against a live Keycloak realm.
- Chart engine next steps (API adapter, golden migration test, poster export, boards): see the plan.
