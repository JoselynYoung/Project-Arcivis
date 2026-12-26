# Arcivis MainApp

The main Arcivis web app for reading learning materials and articles, taking
practice quizzes, and contributing or reviewing community content.

## Stack

- SvelteKit 3, Svelte 5, and TypeScript
- Tailwind CSS v4
- Supabase Auth, PostgREST, and Storage
- Tiptap for rich content and KaTeX for math rendering

## Setup

Install dependencies and create a local environment file:

```sh
npm install
cp .env.example .env.local
```

Set `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`.

Start the development server:

```sh
npm run dev
```

## Checks

```sh
npm run check
npm run lint
npm run test:unit
npm run test:e2e
npm run build
```

## Project references

Workspace documentation lives in `../Documentation Arcivis/reference/main-app/`
and is not included in a standalone clone of this repo.

- [AGENTS.md](AGENTS.md) — repository workflow and safety rules
- [Roadmap](../Documentation%20Arcivis/reference/main-app/roadmap.md) — stages, scope, and deferred work
- [Architecture](../Documentation%20Arcivis/reference/main-app/architecture.md) — current routes, stack, and code structure
- [Schema](../Documentation%20Arcivis/reference/main-app/schema.md) — migration-backed database structure
- [Changelog](../Documentation%20Arcivis/reference/main-app/changelog.md) — release history
- [Backlog](../Documentation%20Arcivis/reference/main-app/backlog.md) — unscheduled ideas

The review queue and community question workflow are under `/contribute`.
`/review` and `/bank` are legacy paths that redirect there. The database also
contains `threads` and `answers` tables, but the main app does not currently
provide a UI for them.

## License

Source code in this repository is licensed under
[AGPL-3.0-or-later](LICENSE). Content licensing for contributions is documented
in the workspace documentation site.
