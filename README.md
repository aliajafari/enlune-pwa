# Enlune web app

The Enlune app for the browser: a React + Vite progressive web app, installable on phones and
desktops. Same design and API as the mobile app (`period-app-mobile`), light and dark themes.

- Production: https://pwa.enlune.app (push a tag `vX.Y.Z`)
- Staging: https://staging-pwa.enlune.app (every push to `main`, after CI)

Both are `noindex`. The marketing site is a separate repository (`enlune-web`, https://enlune.app).

## Layout

```
apps/web/        the web app (Vite, React 19, React Router, TanStack Query, react-hook-form + zod, Motion)
packages/core/   platform-free code shared with the mobile app later: API client, DTO types,
                 validation schemas, auth error copy, design tokens (light + dark palettes)
deploy/          nginx config for the image, pinned SSH host key of the server
```

`@enlune/core` is consumed as TypeScript source (no build step). The colour variables for both
themes are generated from `packages/core/src/theme/tokens.ts` at build time
(`import 'virtual:enlune-tokens.css'`, `apps/web/scripts/tokensCss.ts`): never hardcode colours,
use `var(--c-...)` (for example `--c-rose-text`, `--c-mint-soft`).

## Develop

```sh
pnpm install
pnpm dev            # http://localhost:5173
```

The app calls the API on its own origin under `/api`. In development Vite forwards `/api` to
`http://localhost:3000` (run `pnpm dev:api` in `period-app-tracker`); set `ENLUNE_API_PROXY` to use
another backend, for example `ENLUNE_API_PROXY=https://staging-pwa.enlune.app/api pnpm dev`.

Checks (CI runs all of them):

```sh
pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

## Conventions

- English UI, Gregorian dates, LTR, but RTL-ready: logical CSS only (`margin-inline-start`,
  `inset-inline-end`, `text-align: start`); ESLint refuses physical left/right in style objects.
- Theme: `ThemeProvider` (`apps/web/src/theme`) follows the system by default; the choice on the
  Me tab is stored on the device (`enlune.theme`) and applied before first paint by
  `public/theme-init.js`.
- Motion: every animation respects `prefers-reduced-motion` (`useReducedMotion()` from Motion).
- The app is a phone-width column (max 480 px), centred on wide screens.
- Security: strict Content-Security-Policy (no inline or third-party script, see
  `deploy/nginx.conf`). The service worker caches the app shell only, never API responses.
  Access token in memory; the refresh token will live in an HttpOnly cookie set by the API.

## Deploy

`.github/workflows/deploy.yml` builds `ghcr.io/aliajafari/enlune-pwa` and runs
`enlune-deploy pwa <env> <tag>` on the server through the restricted `deployer` key (repository
secret `DEPLOY_SSH_KEY`). Server side: `docs/operations/deploy-server.md` in `period-app-tracker`.
