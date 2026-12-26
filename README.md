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

- `AGENTS.md` — repository workflow and safety rules
- `Docs/ROADMAP.md` — stages, scope, and deferred work
- `Docs/ARCHITECTURE.md` — current routes, stack, and code structure
- `Docs/SCHEMA.md` — migration-backed database structure
- `Docs/CHANGELOG.md` — release history
- `Docs/BACKLOG.md` — unscheduled ideas

The review queue and community question workflow are under `/contribute`.
`/review` and `/bank` are legacy paths that redirect there. The database also
contains `threads` and `answers` tables, but the main app does not currently
provide a UI for them.
