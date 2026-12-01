# BluPresenter

[Official website](https://www.blupresenter.com)

BluPresenter shows song lyrics and slides on projector windows. It also manages a song library, schedules and live sessions for organizations. Other devices can follow a live session through a shared link.

## How it fits together

| Part | Stack | Hosted on |
|---|---|---|
| `app/` | React 19, TypeScript, Vite, React Router, Tailwind, shadcn/ui; installable PWA with offline songs | Cloudflare (static assets) |
| `api/` | NestJS, TypeORM, Socket.io | AWS Lightsail container service |
| `supabase/` | Postgres migrations, seeds and local config; Supabase Auth | Supabase |

The app talks only to the API (REST plus a Socket.io connection for live sessions). The API owns auth (wrapping Supabase Auth), the database and the Spotify/YouTube playlist integrations. More detail is in [`agents/architecture.md`](agents/architecture.md).

## Getting started

### Requirements

- Node.js, version in [`.nvmrc`](.nvmrc)
- pnpm, version in `packageManager` of the root [`package.json`](package.json)
- [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) and Docker, for the local database and auth

### 1. Install

From the repository root (it is a pnpm workspace, so this installs both `app/` and `api/`):

```sh
pnpm install
```

### 2. Start Supabase

```sh
supabase start
```

This applies the migrations in `supabase/migrations/` and the seeds in `supabase/seeds/`, which create one user:

- Email: `admin@example.com`
- Password: `password`

`supabase status` prints the local URLs and keys needed in the next step. Studio runs at <http://localhost:54323>, and emails sent locally (password reset, OTP) are captured at <http://localhost:54324>.

### 3. Configure the environment

The app and the API both read one `.env` at the repository root:

```sh
cp .env.sample .env
```

For local development, fill in `SUPABASE_URL`, `SUPABASE_KEY` (the anon key) and `SUPABASE_JWT_SECRET` from `supabase status`. The database defaults already match the local Supabase. Everything else is optional; the comments in [`.env.sample`](.env.sample) explain each variable.

### 4. Run

```sh
pnpm dev
```

This starts the app on <http://localhost:5173> and the API on <http://localhost:3000>. With `ENABLE_API_DOCS=true`, the API's Swagger UI is at <http://localhost:3000/docs>.

### 5. Sample songs (optional)

```sh
pnpm --filter blu-presenter-api seed:songs
```

This imports the song files in `supabase/seeds/songs/` into the first organization. Songs that already exist are skipped. Add `--help` for its options. To sync songs from GitHub repositories instead, see [`api/src/vcs-sync/README.md`](api/src/vcs-sync/README.md).

## Everyday commands

Run these from the repository root:

| Command | What it does |
|---|---|
| `pnpm dev` | Start app and API in watch mode |
| `pnpm build` | Build both projects |
| `pnpm test` | Run both test suites once |
| `pnpm lint` | Lint both projects (check only) |
| `pnpm typecheck` | Type-check both projects |

Inside `app/`, `pnpm test` runs in watch mode. Use `pnpm test run` to run the tests once. Inside `api/`, `pnpm lint` rewrites files with `--fix`.

## Deployment

- **API:** each push to `master` that touches `api/` runs [`api-build-and-deploy.yml`](.github/workflows/api-build-and-deploy.yml). It builds `api/Dockerfile`, pushes the image to ECR and redeploys the Lightsail container service.
- **App:** manual. Run `pnpm run deploy` in `app/` to build and `wrangler deploy` to Cloudflare. It needs `CLOUDFLARE_API_TOKEN` exported, or `wrangler login`. Security headers are in [`app/public/_headers`](app/public/_headers).
- **Database:** migrations are applied to the hosted Supabase project by hand (`supabase db push`). Apply them before deploying code that depends on them.

## Contributing

[`AGENTS.md`](AGENTS.md) and the files in [`agents/`](agents/) describe the conventions for the app, the API and the database. They are written for coding agents but are equally useful for people.

## License

This project is licensed under the [GNU General Public License v3.0 or later (GPL-3.0-or-later)](LICENSE.md).

Copyright (C) 2025 Matias G. Henschel

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License for more details.

For questions or issues, please visit the [GitHub issues page](https://github.com/mghextreme/blu-presenter/issues).

### Font Licenses

The fonts included in this project (`app/src/fonts/`) are licensed under the SIL Open Font License (OFL), which is compatible with GPL-3.0. See [app/src/fonts/OFL.txt](app/src/fonts/OFL.txt) for full license details and copyright notices for each font.
