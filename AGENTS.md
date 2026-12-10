# AGENTS.md

Single-package **Angular 21** app (D20 — virtual tabletop with Dice, map, initiative, video, Discord activity mode). **Frontend only**: the backend lives elsewhere (dev expects `http://localhost:3001`; prod URL is in `src/environments/environment.prod.ts`).

## Commands (use pnpm — `angular.json` sets `packageManager: pnpm`)

- `pnpm start` — dev server at `http://localhost:4200`
- `pnpm typecheck` — **not** a tsc run; it's `ng build --configuration development`. This is the fast verification gate.
- `pnpm build` — production build (budgets enforced: initial warn 500 kB / error 1 MB). Output: `dist/d20/browser`
- `npx ng test --watch=false` — one-shot unit tests. Runner is **Vitest + jsdom** (`@angular/build:unit-test`); watch mode is on by default in a TTY.
  - single file: `npx ng test --watch=false --include src/app/services/socket.service.spec.ts`
  - single test name: `npx ng test --watch=false --filter "should create"`
- Format: `npx prettier --write .` (printWidth 100, singleQuote, Angular parser for `.html`). **There is no lint script and no ESLint config.**
- `ng e2e` does **not** work — no e2e target or framework is configured despite the README mentioning it.

Suggested order: `pnpm typecheck` → `npx ng test --watch=false` → `npx prettier --write .`

**Known-failing suite:** `src/app/app.spec.ts` currently fails with `window.matchMedia is not a function` (ThemeService uses `matchMedia`, jsdom has no mock). The other 13 spec files pass — don't assume your change broke the suite if only `app.spec.ts` fails.

## Architecture

- Entry: `src/main.ts` → `src/app/app.ts`. All routes are lazy `loadComponent` in `src/app/app.routes.ts`: `/`, `/login`, `/sessions`, `/play/:roomId` (wildcard redirects to `/`).
- Directories: `src/app/pages/` = routed screens; `src/app/components/` = feature UI (`board`, `dice`, `lobby`, `dm`, `initiative`, `presence`, `reactions`, `media`); `src/app/services/` = root-provided singletons using `inject()`.
- Realtime/state: `SocketService` (socket.io) + `RoomStateService` hold the live room state. `PeerService` = peerjs video calls. `DiscordService` + `@discord/embedded-app-sdk` for the embedded Discord activity. `three.js` powers the 3D dice (the `play-room` lazy chunk is ~1.9 MB raw — expected, don't try to inline it).
- The board has two view modes, toggled by `MapBoardComponent.viewMode` (`'2d'` default | `'3d'`): 2D is the DOM/CSS-transform layer; 3D (`board3d.component.ts` + `board3d.scene.ts`) renders tokens as three.js standee figures with shadows, fully driven by the same `zoom`/`panX`/`panY` signals and the same `tokenMove`/`mapPing` socket outputs — no backend changes. 3D quirks: YouTube backgrounds fall back to a procedural grid (can't texture WebGL from an iframe); the rotation handle and direct HP input exist only in 2D (use the quick menu in 3D); token/background images must be CORS-enabled for WebGL (falls back to initials/grid); if WebGL is missing, the board auto-emits `unavailable` and falls back to 2D.

## Gotchas

- **Never read API/socket URLs from `environment` directly** — go through `RuntimeEndpointsService`. When the app runs inside a Discord activity (URL contains `frame_id`), the API becomes relative `/api` and the socket is `window.location.origin` with path `/socketio` (production must proxy both); otherwise it falls back to `environment.apiUrl` / `environment.socketUrl`.
- `src/environments/environment.ts` is swapped for `environment.prod.ts` only in the production build (`fileReplacements` in `angular.json`).
- DM auth token is stored in `sessionStorage` under `d20.dm.token` (`DmAuthService`); session endpoints send it as a Bearer header (`SessionsService`).
- Deploy is Vercel (`vercel.json`): builds with `npx ng build --configuration production` but `installCommand` is `npm install` (npm lockfile is gitignored) — don't "fix" it to pnpm without checking with the user.
- `pnpm-workspace.yaml` only allows native build scripts (esbuild, lmdb, …) — this is **not** a monorepo.

## Conventions

Project-wide Angular rules live in `.github/copilot-instructions.md` and `.gemini/GEMINI.md` (identical content) — follow them. Highlights that differ from defaults:

- Do NOT set `standalone: true` (it's the default in v20+). Note: some existing components still set it; don't copy that pattern into new code.
- No `@HostBinding`/`@HostListener` decorators (use the `host` object), no `ngClass`/`ngStyle` (use `class`/`style` bindings), no `*ngIf`/`*ngFor` (use `@if`/`@for`).
- `input()`/`output()` functions, `computed()` for derived state, `ChangeDetectionStrategy.OnPush`, signals with `.update()`/`.set()` (never `.mutate()`), `inject()` over constructor injection.
- Accessibility must pass axe and WCAG AA.
- Templates/styles referenced from a component use paths relative to the component TS file.
