# Arcivis Database Schema

**Repository migrations:** `0001` through `0036_bank_soal_pahamify_mini.sql`

This describes the schema represented by migration files in this repository.
It does not confirm which migrations have been applied to a live Supabase
project.

---

## 1. Overview

This document defines the database schema for Arcivis. It describes each entity, its fields, the relationships between entities, the rationale behind key design decisions, and the scope explicitly excluded from the current schema.

No ERD file is currently present in this repository.

## 2. Design Principle

Arcivis is organized around a single central entity: **Content**. Learning materials, Articles, and Practice packages are treated as instances of this one entity, distinguished by a `type` field, rather than as separate, independently modeled systems. This reflects the platform's core identity as a unified knowledge archive and ensures that cross-cutting features — bookmarking, contribution tracking, review status — apply uniformly across all content types.

## 3. Entities

### 3.1 `profiles`

Represents a platform user.

| Column     | Type      | Description                                                                          |
| ---------- | --------- | ------------------------------------------------------------------------------------ |
| id         | uuid      | Primary key                                                                          |
| name       | string    | Display name                                                                         |
| role       | text      | `guest` \| `member` \| `contributor` \| `moderator` \| `admin`; defaults to `member` |
| bio        | text      | Profile biography; defaults to an empty string                                       |
| created_at | timestamp | Profile creation time                                                                |

### 3.2 `content`

The central entity. All Learning, Article, and Practice records are stored here.

| Column                | Type             | Description                                                                                                                                             |
| --------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| id                    | uuid             | Primary key                                                                                                                                             |
| type                  | string           | Content category. Stored as free text rather than an enumerated type, allowing new categories to be introduced without a schema migration.              |
| title                 | string           |                                                                                                                                                         |
| description           | text, nullable   |                                                                                                                                                         |
| status                | string           | `draft` \| `direview` \| `diverifikasi` \| `revisi` \| `ditolak`                                                                                        |
| cover_image           | string, nullable | Contributor-supplied cover image. When absent, the interface applies a default gradient-and-icon treatment.                                             |
| author_id             | uuid, nullable   | Foreign key → `profiles.id`; verified content survives account deletion with no author. The display label is derived from `type` at render time.        |
| subject_id            | uuid, nullable   | Foreign key → `subjects.id`. Nullable, as not all content maps to a defined school subject.                                                             |
| body                  | jsonb, nullable  | Tiptap/ProseMirror-compatible document using editor schema version 1. Required for Learning and Article records in `direview` or `diverifikasi` status. |
| editor_schema_version | integer          | Editor document contract version. Version `1` is currently supported.                                                                                   |
| created_at            | timestamp        |                                                                                                                                                         |
| updated_at            | timestamp        |                                                                                                                                                         |

### 3.3 `content_resources`

Attachments associated with a content record (documents, video, external links).

| Column        | Type   | Description                 |
| ------------- | ------ | --------------------------- |
| id            | uuid   | Primary key                 |
| content_id    | uuid   | Foreign key → `content.id`  |
| resource_type | string | e.g. `pdf`, `video`, `link` |
| url           | string |                             |

### 3.4 `subjects`

Reference table for academic subjects.

| Column    | Type   | Description               |
| --------- | ------ | ------------------------- |
| id        | uuid   | Primary key               |
| name      | string |                           |
| icon_name | string | Maps to an interface icon |

### 3.5 `tags` and `content_tags`

Free-form keyword classification, associated with content in a many-to-many relationship. Used for content that does not map cleanly to a `subject`, and also used for Article categories (see §4.6).

**`tags`**

| Column | Type   | Description                                                                                                                                     |
| ------ | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| id     | uuid   | Primary key                                                                                                                                     |
| name   | string | Human-readable display name                                                                                                                     |
| slug   | string | Canonical lowercase ASCII identity, unique across tags. Provisioned ahead of a UI consumer — see §4.6 for the reasoning and its current status. |

**`content_tags`**

| Column     | Type | Description                |
| ---------- | ---- | -------------------------- |
| content_id | uuid | Foreign key → `content.id` |
| tag_id     | uuid | Foreign key → `tags.id`    |

### 3.6 `bookmarks`

Records a user's saved content, applicable uniformly across all content types.

| Column     | Type | Description                 |
| ---------- | ---- | --------------------------- |
| user_id    | uuid | Foreign key → `profiles.id` |
| content_id | uuid | Foreign key → `content.id`  |

### 3.7 `questions`

Questions associated with a content record of type `practice`.

| Column        | Type           | Description                |
| ------------- | -------------- | -------------------------- |
| id            | uuid           | Primary key                |
| content_id    | uuid           | Foreign key → `content.id` |
| text          | string         |                            |
| options       | jsonb          | String array               |
| correct_index | int            |                            |
| explanation   | text, nullable |                            |
| difficulty    | text, nullable |                            |
| topic         | text, nullable |                            |

### 3.8 `attempts`

Records a completed practice or quiz session.

| Column           | Type                | Description                                                                                                         |
| ---------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------- |
| id               | uuid                | Primary key                                                                                                         |
| user_id          | uuid                | Foreign key → `profiles.id`                                                                                         |
| content_id       | uuid, nullable      | Foreign key → `content.id`. Null when the session originates from the Quiz Generator rather than a curated package. |
| generator_config | jsonb, nullable     | Stores the selected subject, topic, difficulty, and mode when `content_id` is null.                                 |
| score            | integer, nullable   |                                                                                                                     |
| completed_at     | timestamp, nullable |                                                                                                                     |

Aggregate statistics (session count, accuracy, total questions completed) are derived from this table at query time rather than stored redundantly.

### 3.9 `announcements`

| Column | Type   | Description |
| ------ | ------ | ----------- |
| id     | uuid   | Primary key |
| title  | string |             |
| body   | string |             |

### 3.10 `schedules`

| Column     | Type   | Description |
| ---------- | ------ | ----------- |
| id         | uuid   | Primary key |
| title      | string |             |
| event_date | date   |             |

### 3.11 `content_view_events`

Raw private view events, used as the source of truth for the Popular/Statistics aggregate reads described in §4.7. This is an event source, not a precomputed counter — no `view_count` column exists anywhere in the schema.

| Column     | Type             | Description                                                                       |
| ---------- | ---------------- | --------------------------------------------------------------------------------- |
| id         | uuid             | Primary key                                                                       |
| content_id | uuid             | Foreign key → `content.id`                                                        |
| user_id    | uuid, nullable   | Authenticated viewer, when available                                              |
| session_id | string, nullable | Opaque anonymous session identifier, not an IP, fingerprint, or device identifier |
| created_at | timestamp        | Server-generated event time                                                       |

### 3.12 `comments`

Per-content discussion. Visible wherever the parent content is visible; posting requires sign-in.

| Column     | Type      | Description                     |
| ---------- | --------- | ------------------------------- |
| id         | uuid      | Primary key                     |
| content_id | uuid      | Foreign key → `content.id`      |
| user_id    | uuid      | Foreign key → `profiles.id`     |
| body       | text      | Comment text, 1-2000 characters |
| created_at | timestamp | Server-generated creation time  |

### 3.13 `reports`

User reports against published content. The app accepts reports; report
triage remains outside the app because there is no report-moderation screen.

| Column     | Type      | Description                     |
| ---------- | --------- | ------------------------------- |
| id         | uuid      | Primary key                     |
| content_id | uuid      | Foreign key → `content.id`      |
| user_id    | uuid      | Foreign key → `profiles.id`     |
| reason     | text      | Report reason, 1-500 characters |
| created_at | timestamp | Server-generated creation time  |

### 3.14 `revisions`

Automatic snapshots of title, body, and status on every content update. Written by a trigger; never directly by clients.

| Column     | Type  | Description                           |
| ---------- | ----- | ------------------------------------- |
| id         | uuid  | Primary key                           |
| content_id | uuid  | Foreign key → `content.id`            |
| editor_id  | uuid  | Foreign key → `profiles.id`, nullable |
| title      | text  | Title before the change               |
| body       | jsonb | Body before the change, nullable      |
| status     | text  | Status before the change              |

### 3.15 `question_bank`

Community question pool, separate from curated packages. Contributors submit
drafts; moderators review them. Verified rows are available in the community
bank. Reuse across curated packages via a join table remains unimplemented.

| Column              | Type            | Description                                                      |
| ------------------- | --------------- | ---------------------------------------------------------------- |
| id                  | uuid            | Primary key                                                      |
| subject_id          | uuid            | Foreign key → `subjects.id`, nullable                            |
| topic               | text            | Nullable topic label                                             |
| difficulty          | text            | `Mudah` \| `Sedang` \| `Sulit`                                   |
| text                | text            | Question text                                                    |
| options             | jsonb           | String array, validated like `questions`                         |
| correct_index       | integer         | Index into options                                               |
| explanation         | text            | Nullable explanation                                             |
| author_id           | uuid            | Foreign key → `profiles.id`                                      |
| status              | text            | `draft` \| `direview` \| `diverifikasi` \| `revisi` \| `ditolak` |
| created_at          | timestamp       | Server-generated event time                                      |
| stimulus_json       | jsonb, nullable | Optional rich Tiptap document for the question stimulus          |
| option_explanations | jsonb, nullable | Optional string array with an explanation per answer option      |

### 3.16 `threads`

Community Q&A thread records. The table exists in the migrations, but the
current `mainApp` source has no thread page or service that consumes it.

| Column     | Type            | Description                                 |
| ---------- | --------------- | ------------------------------------------- |
| id         | uuid            | Primary key                                 |
| subject_id | uuid, nullable  | Foreign key → `subjects.id`                 |
| text       | text            | Plain-text summary                          |
| body       | jsonb, nullable | Rich Tiptap body; added by migration `0024` |
| author_id  | uuid            | Foreign key → `profiles.id`                 |
| status     | text            | `open` \| `resolved`                        |
| created_at | timestamp       | Server-generated creation time              |

### 3.17 `answers`

Answers belonging to a community Q&A thread. The table is migration-backed but
is not currently consumed by a main-app service or route.

| Column      | Type      | Description                           |
| ----------- | --------- | ------------------------------------- |
| id          | uuid      | Primary key                           |
| thread_id   | uuid      | Foreign key → `threads.id`            |
| author_id   | uuid      | Foreign key → `profiles.id`           |
| body        | jsonb     | Rich Tiptap answer document           |
| is_accepted | boolean   | Whether the thread author accepted it |
| is_verified | boolean   | Curator verification flag             |
| created_at  | timestamp | Server-generated creation time        |

### 3.18 `review_notes`

Immutable notes attached to a content-review decision.

| Column      | Type           | Description                                                            |
| ----------- | -------------- | ---------------------------------------------------------------------- |
| id          | uuid           | Primary key                                                            |
| content_id  | uuid           | Foreign key → `content.id`                                             |
| reviewer_id | uuid, nullable | Foreign key → `profiles.id`; set null if the profile is deleted        |
| decision    | text           | `diverifikasi` \| `revisi` \| `ditolak` \| `draft`                     |
| message     | text           | Optional moderator note; at least one of message or quote is non-empty |
| quote       | text           | Optional quoted passage                                                |
| created_at  | timestamp      | Server-generated decision-note time                                    |

## 4. Design Decisions

**4.1 Unified content table.** A single `content` table was chosen over separate tables per content type. This avoids requiring every cross-content feature (bookmarking, contribution history, moderation status) to query and merge results across multiple tables, and keeps the schema consistent with the platform's content model. Fields specific to a single content type (such as question data) are stored in attached tables rather than as additional nullable columns on `content`.

**4.2 Free-text content type.** The `type` field on `content` is stored as a string rather than a database-level enumeration, permitting new content categories to be added through data insertion alone.

**4.3 Nullable subject reference.** `content.subject_id` is nullable to accommodate content that does not correspond to a defined academic subject. Such content is classified through `tags` instead.

**4.4 No dedicated statistics table.** Aggregate metrics for practice/quiz activity are computed from `attempts` on demand rather than maintained as separate running totals, avoiding a class of data-synchronization issues at a scale where computed aggregation is not a performance concern. (Content view counts follow the same on-demand principle; see §4.7.)

**4.5 Structured content bodies.** Learning and Article bodies are stored in
`content.body` as nullable JSONB using Tiptap/ProseMirror document schema
version 1. The root is `doc`; supported nodes are `paragraph`, `blockquote`
(migrations `0026`–`0028`), `heading` (levels 1–6, migration `0031`),
`orderedList`, `bulletList`, `listItem`, `image`, `math`, and text. Supported
marks are `bold`, `italic`, `underline`, `strike`, `code`, `link` (migration
`0032`, `href` limited to http/https or site-relative URLs), `fontFamily`, and
`fontSize`. Inline math lives inside a paragraph or heading as a `math` child
with canonical LaTeX in `attrs.latex`; block math is a paragraph holding a
single `math` child. Images store a content-owned path in the private
`content-body-assets` Storage bucket. Body writes are validated by a database
trigger. Learning and Article records in `direview` or `diverifikasi` must
have a valid body. Practice bodies remain nullable.

**4.6 Tag identity, semantics, and the `slug` exception.** Tags remain reusable many-to-many
classification through `content_tags`. Article categories are
ordinary tags and may be multiple; there is no primary-category constraint.
A `tags.kind` field (to distinguish e.g. `category` from `topic`) was considered
and deliberately rejected — a single flat tag system was judged sufficient, and
adding that distinction now would build taxonomy structure ahead of a concrete
need.

`tags.slug` is the one deliberate exception to that same ahead-of-need
principle. It is a unique canonical lowercase ASCII identity generated from
`tags.name`, intended as a stable identifier for future use in URLs or
filtering. **As of Phase 2, `slug` has no UI consumer** — no route, filter, or
component reads it. It was provisioned now, rather than added later, because
retrofitting a stable identifier onto existing tag rows after they accumulate
real data was judged more costly than carrying one unused column today. This
is a recorded exception, not a precedent: new columns are still expected to
trace to a concrete UI need unless a similarly explicit exception is argued
and approved.

**4.7 Private view events and Popular/Statistics aggregation.** A view is recorded only for published
(`diverifikasi`) content through the controlled `record_content_view` RPC. A
viewer is counted at most once per content per 24-hour window, by authenticated
`user_id` or opaque anonymous `session_id`. Raw events in `content_view_events`
are not publicly readable, and no IP, fingerprint, user-agent, or precomputed
`view_count` is stored.

Aggregate counts are exposed through two read-only RPCs, one per content type
domain: `get_learning_view_counts` and `get_article_view_counts`, each
accepting an optional content-id filter and returning `(content_id, count)`
pairs computed on demand from `content_view_events` — consistent with the
no-precomputed-totals principle in §4.4. These back the existing "Paling
Populer" UI sorting, which predates Stage 6 and was not introduced by this
schema. The changelog records both RPCs as verified against the project's
Supabase instance during Stage 6 Phase 2; this document does not re-verify
their current live deployment. The Statistics route also aggregates the
signed-in user's `attempts` in the application service; it does not use a
separate statistics table or RPC.
**4.8 Author display names.** Content lists show the author's `profiles.name` through the read-only `get_author_names` RPC (one call per list, UUIDs in, display names out), never by embedding `profiles` in content queries. Only the display name is exposed; no email or personal data leaves the database. Deleted accounts keep their profile row with the name soft-cleared to "Pengguna Terhapus" (D-024), so existing comments and history keep rendering.

**4.9 Roles and content statuses.** The current role constraint is `guest`,
`member`, `contributor`, `moderator`, and `admin`; the role migration maps
legacy `reviewer` and `verifier` profiles to `moderator` and promotes existing
authors to `contributor`. `content.status` and `question_bank.status` accept
`draft`, `direview`, `diverifikasi`, `revisi`, and `ditolak` (migrations
`0025`, `0029`, and `0030`). In the contribution UI, `revisi` is the
resubmittable state; `ditolak` is shown as a final decision and can be deleted
by its author. Do not treat these workflow values as database enum types.

**4.10 Community Q&A tables.** `threads` and `answers` are migration-backed
tables (`0023`, with the optional rich thread body added in `0024`). They are
separate from `question_bank` and are not currently consumed by a route or
service in `mainApp`. They are also absent from the current generated
`database.types.ts`; do not assume typed application access exists.

## 5. Scope Excluded from the Current Schema

No separate `reviews` or `verifications` tables exist. Content review decisions
use `content.status`, revision snapshots use `revisions`, and explanatory
moderator notes use `review_notes`. `comments`, `reports`, `threads`, and
`answers` are present in the migration-backed schema.

The following entities were considered and are explicitly excluded from the current schema.

| Entity                            | Rationale                                                                                           | Revisit condition                                       |
| --------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `collections`, `collection_items` | Would support curated, cross-content-type groupings; no database-managed interface exists.          | When homepage curation needs database-driven management |
| `organizations`                   | Would store partner metadata for collaborative content initiatives; no management interface exists. | Alongside `collections`                                 |
| `material` as a distinct entity   | Functionally redundant with `content_resources`.                                                    | Not planned                                             |
| `tags.kind`                       | Tag sub-types (for example `category` vs. `topic`) were rejected in favor of a flat tag system.     | Only if a concrete UI need for tag sub-typing emerges   |

## 6. Validation Summary

This schema reflects the repository's migration history through `0036`. It
was checked against the current source and migration files in this update; the
live Supabase schema was not inspected.

1. Core content, practice, authentication, contribution, review, and profile workflows have corresponding database structures.
2. `threads` and `answers` exist in migrations but are not wired into the main-app source; both are also absent from the generated database types.
3. No entity or column included in this schema lacks a defined use case, **with one recorded exception**: `tags.slug` (§4.6), provisioned before a UI consumer as a deliberate exception.
4. The `content_view_events` table and its two aggregate RPCs (`get_learning_view_counts`, `get_article_view_counts`) support the "Paling Populer" sorting behavior without a precomputed view counter.
