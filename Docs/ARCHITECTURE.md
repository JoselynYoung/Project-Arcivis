# Arcivis MainApp Architecture

This document describes the current `mainApp` implementation. For project
scope and stage decisions, see `Docs/ROADMAP.md`; for the database contract,
see `Docs/SCHEMA.md`.

---

## 1. Technology Stack

- **Framework**: SvelteKit 3 with Svelte 5 (Runes).
- **Language**: TypeScript.
- **Styling**: Tailwind CSS v4 through `@tailwindcss/vite`.
- **Icons**: `@lucide/svelte`.
- **Backend**: Supabase Auth, PostgREST, and Storage through `@supabase/supabase-js`.
- **Editor and math**: Tiptap 3 and KaTeX.
- **Shared import alias**: `#lib` maps to `src/lib` in `package.json` and
  `tsconfig.json`.

Internal links use `resolve()` from `$app/paths`, including links to dynamic
routes.

## 2. Directory Structure

```text
src/
├── lib/
│   ├── assets/             # App assets, including the favicon
│   ├── components/         # Shared UI, editor, content, and quiz components
│   ├── constants/          # Navigation, routes, and presentation constants
│   ├── mocks/              # Home presentation data
│   ├── services/           # Supabase access and document normalization
│   ├── types/              # Application and generated database types
│   └── utils/              # View-session and quiz-generator state
└── routes/
    ├── +layout.svelte
    ├── +page.svelte        # Home
    ├── articles/           # Collection → detail → read
    ├── bank/+page.ts       # Permanent redirect to /contribute
    ├── contribute/         # Contribution, review, and question workflows
    ├── dev/                # Development-only auth/RLS/storage probes
    ├── learning/           # Collection → detail → read
    ├── login/              # Sign-in and password reset
    ├── practice/           # Packages, quizzes, and Quiz Generator
    ├── profile/
    ├── review/+page.ts     # Permanent redirect to /contribute
    ├── settings/
    └── statistics/
```

The current contribution routes are:

- `/contribute` — contribution lists and role-gated review tools.
- `/contribute/new` — article or learning-material composer.
- `/contribute/[id]` — the author's contribution editor.
- `/contribute/soal` — community question submission.

`/bank` and `/review` redirect to `/contribute`; they are not independent
interfaces. The main app has database tables for community threads and answers,
but no thread or answer routes/services in the current `src` tree. Do not
describe those tables as an implemented main-app discussion UI.

Development probes under `/dev` return 404 outside development builds.

## 3. Routing Conventions

Learning and Articles follow:

```text
/{module} → /{module}/[id] → /{module}/[id]/read
```

Curated Practice packages follow:

```text
/practice → /practice/[ID] → /practice/[ID]/quiz
```

The existing Practice route directory is spelled `[ID]` in the filesystem;
new dynamic route folders should use lowercase `[id]`. The Quiz Generator is a
tool, not Content, and follows `/practice/quiz-generator` →
`/practice/quiz-generator/session`.

Use route-pattern literals with `resolve()` for internal navigation. For
dynamic links, provide the matching `params` object inline.

## 4. Data and State

- `src/lib/services/` contains the Supabase client and service modules for
  authentication, subjects, schedules, learning, articles, practice,
  questions, attempts, bookmarks, profiles, author names, contributions,
  review notes, revisions, comments, reports, and the community question bank.
- `src/lib/types/database.types.ts` contains the typed Supabase table contract.
  It currently does not declare every table present in migrations; see
  `Docs/SCHEMA.md` for the migration-backed schema and the known mismatch.
- `src/lib/mocks/home.ts` supplies remaining Home presentation data. Main
  learning, article, practice, profile, and community data is read from
  Supabase.
- `src/lib/utils/quizGeneratorState.svelte.ts` holds Quiz Generator setup state
  between its setup and session routes.
- The contribution composer keeps an editor backup in local storage under
  `kontribusi-draft-backup`; this is feature-specific, not a general
  persistence pattern.

## 5. AI Collaboration Conventions

1. Add pages under `src/routes/` and use the route conventions above.
2. Put shared components in `src/lib/components/` and import them via
   `#lib/components/...`.
3. Use Svelte 5 Runes (`$state`, `$derived`, `$props`, and `$effect`); do not
   use `export let` or legacy `$:` reactivity.
4. Keep Supabase access in the existing service modules where practical.
5. Use Tailwind utility classes and `@lucide/svelte`; follow
   `Docs/DESIGN_GUIDELINES.md` for visual and accessibility rules.
6. Available verification commands are `npm run check`, `npm run lint`,
   `npm run test:unit`, `npm run test:e2e`, and `npm run build`.
