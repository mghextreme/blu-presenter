# Frontend (`app/`)

## Commands

```bash
pnpm dev                      # dev server
pnpm build                    # type check + production build
pnpm check                    # format check + lint + type-check (Vite+: Oxfmt, Oxlint)
pnpm lint                     # Oxlint only
pnpm fmt                      # format with Oxfmt (rewrites files)
pnpm test run                 # all tests, once
pnpm test run <file-pattern>  # specific tests, once
```

`pnpm test` without `run` (and `pnpm test:ui`) is interactive and never exits.

## Structure

- `src/routes/` — pages and their `*.loader.ts`; all routes are declared in `src/routes/router.tsx`.
- `src/layouts/`, `src/components/` (`ui/` is shadcn), `src/hooks/` (providers and hooks), `src/lib/` (pure helpers), `src/types/`.
- `src/services/` — one class per API resource, extending `ApiService`. Components get them through `useServices()`.
- State: Zustand for global client state (`useAuth` holds session, user and organizations), TanStack Query for server data.
- Routes are lazy-loaded (`lazy` in `router.tsx`); keep page modules free of exports the router needs eagerly (loaders live in `*.loader.ts`).

## Server data (TanStack Query)

- **Services own the cache.** Each read has a query definition on its service (`songsService.byIdQuery(id, secret)`, built with `queryOptions` and a key under the resource prefix, e.g. `['songs', …]`) plus an imperative method (`getById`) built on `queryClient.query(...)`. Mutation methods invalidate the resource prefix themselves; components never invalidate.
- **Pages with a loader** read with `useSuspenseQuery(service.xQuery(<same args as the loader>))`; other reads use `useQuery` (with `enabled` for conditional reads). No reads in `useEffect` + `setState`.
- **User-triggered writes** use `useMutation` and its `isPending`/`onError`, not manual loading state.
- **Paginated lists** use `useFilteredList` (built on `useInfiniteQuery`) with the resource's key prefix.
- Client defaults are in `src/lib/query-client.ts` (offline-aware `networkMode: 'always'`, 30 s stale time, no refetch on focus/reconnect, no retry). In tests use `render` / `createQueryWrapper` from `@/test/test-utils`, which share those defaults.
- TanStack Query 5.105 deprecates `fetchQuery`, `ensureQueryData`, `prefetchQuery` and `FetchQueryOptions`: use `queryClient.query(...)`.

## Controller

`ControllerProvider` creates one Zustand store per provider (the live controller persists to storage; previews don't). Read it with a selector so components re-render only for what they use: `useController((s) => ({ next: s.next, selection: s.selection }))`.

Layout: below `md` one panel at a time, in tabs; from `md` to `lg` Plan alone, or Schedule and Live side by side; from `lg` three columns. Below `lg` the Live panel puts the preview and controls at the bottom, within reach of the thumb.

## Page layout

- Wrap page content in `PageContent width="wide" | "narrow"` (`wide` for lists, viewers and two-column editors; `narrow` for single-column forms). Elements that must align with it from outside use `pageColumn()` from `@/lib/page-column`.
- Page-level selectors and actions go in the app header through `AppHeaderPortal`.
- List rows use `ListItemCard`, or the class names in `@/lib/list-item-layout`.

## Responsive rules

- Let rows wrap by content (`flex-wrap` with `basis`/`grow`), not at a width threshold: a threshold makes the layout jump at in-between widths.
- Gate hover-only UI on `pointer-fine:`, not on width: phones held sideways and tablets are wide but cannot hover.
- Submenus have no room in the phone drawer; below `md`, list their choices inline.
- Check layouts at in-between widths too (320, 340, 618–666, 827 and a phone held sideways at 844×390), not only at the breakpoints, and with touch as well as a mouse.

## Conventions

- TypeScript strict mode, with `noImplicitAny: false`.
- Path alias `@/*` → `src/*`. Use named exports.
- File naming in `src/types/`: `.interface.ts` (data shapes), `.type.ts` (aliases/unions), `.class.ts` (classes), `.schema.ts` (Zod schemas).
- Tailwind utility classes; merge classes with `cn()` from `@/lib/utils`.
- **Read-only props:** type every component's props as `Readonly<…>` (`function Foo({ a }: Readonly<FooProps>)`), as SonarQube requires.
- **shadcn/ui first:** check whether shadcn provides a component before building one. Add components with `pnpm dlx shadcn@latest add <component>`. Because `tailwind.config.js` exists, the CLI serves the Tailwind v3 variant: set `"config": ""` in `components.json` for the add, then fix the imports to `@/lib/utils` and the individual `@radix-ui/react-*` packages (not the `cn` or `radix-ui` packages). The CLI can overwrite customized files (e.g. `button.tsx`), so check the diff and restore customizations. For composite patterns (e.g. date pickers) follow shadcn's documented composition (Popover + Calendar) instead of writing wrappers. Config: `components.json`.
- **Translations:** use `useTranslation('<namespace>')`; namespaces are the files in `locales/<lang>/`. Add every key to both `en` and `pt`.
- **Element size:** observe it with `useElementResize`, not `new ResizeObserver`; it also works in projector pop-out windows.
- **Sign-out:** navigate to `/logout` (`useSignOut`), never call the auth service directly, so leave-page guards (`useBlocker`) can intercept it.
- **Keyboard shortcuts:** a global handler skips events with `event.defaultPrevented`, so the Controller's own shortcuts (e.g. Ctrl+B for blank screen) win.
- **User-supplied URLs:** open or link them only through `safeExternalUrl()` from `@/lib/utils`, which allows `http(s)` only.
- Build, test config and vendor chunk splitting: `app/vite.config.ts`. Lint and format rules live in the repo-root `vite.config.ts` (Vite+ reads them only from the workspace root).

## Tests

- Vitest (through Vite+) + Testing Library, in `__tests__/` next to the code, named `*.spec.ts(x)`. Import test APIs from `vite-plus/test`, not `vitest` (enforced by lint).
- Render with `render` from `@/test/test-utils`.
- When mocking named exports, put the export's name in the mock object, not `default`.
