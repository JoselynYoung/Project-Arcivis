# Backlog — Not in Active Roadmap

Ideas scoped but not scheduled into any current stage. No timeline, no commitment.

## Learning — Multi-format resource

- PDF/book, infographic, mindmap (check: static image vs interactive — different structural needs), cheatsheet, video, audio/podcast.
- No new entity needed — all covered via `content_resources.resource_type` (free text).

## Practice — Future Adaptive / Customizable Experience

- One primary practice CTA: **Kerjakan**.
- Future practice customization may include:
  - stopwatch on/off;
  - learning/reading mode vs. practice mode;
  - show/hide explanations, comments, and notes;
  - accessibility customization such as font size, color/background choices, and dyslexia-friendly font.
- Timer/benchmark modes are optional customization, not mandatory per-question timeouts:
  - total package/page timer;
  - per-question benchmark timer that resets when moving to the next question;
  - fixed official-style time allocation.

## Practice — Future Question Bank

- Record the agreed architectural direction:
  - The current Stage 5 schema remains **CONTENT → QUESTIONS**.
  - Future Community/Question Bank work may allow one question to be reused across multiple practice packages through a join table.
  - Questions stay out of the standalone-CONTENT-entity shape unless a future approved design requires it.

## Article — Reading ecosystem

- Curated external sources (NASA, NatGeo, BBC, etc. — link/reference only, not scraping).
- Community writing (already covered by the standard Content workflow).

## Community & Contribution model (current implementation and open decisions)

- **Initial problem, partially addressed**: the separate `question_bank` table lets a contributor submit a single question without first building a complete Practice package. It remains separate from curated `content` → `questions`.
- **Direction agreed**: future reuse of community questions in curated packages should use a join table (`question_id` ↔ `package_id`), not make each `Question` a standalone Content entity. The join table and Quiz Generator integration are not implemented.
- Two tiers, coexisting (not competing): Community content (usable as soon as it passes basic validation — "rolling release") vs. Verified/Official package (curated, recommended — "stable release").
- Current `question_bank` flow: contributor draft → moderator review → `diverifikasi`, with `revisi` and `ditolak` outcomes. The verified-only read service exists, but no current app route consumes it as a public question-bank page; official-package selection/reuse remains future work. Community Q&A threads are a separate feature in `communityApp`.
- **Role vs. content status — kept separate**: database roles are `guest`, `member`, `contributor`, `moderator`, and `admin` (owner decision 2026-10-29: Reviewer and Verifier were merged into Moderator). Authenticated users default to Member; Contributors submit drafts; Moderators review and decide. Content statuses include `draft`, `direview`, `diverifikasi`, `revisi`, and `ditolak`.
- The content review queue is in `/contribute`; `/review` redirects there. Report triage still has no moderation screen.
- Open questions, unresolved on purpose: whether a future community contribution type beyond individual questions needs another workflow; whether a contributor reputation system is needed; and how curators choose bank questions for official packages.

## Community — Atomic Contribution

- Individual question submission without an official package exists through `question_bank` and `/contribute/soal`.
- Future work is reusing verified community questions in official packages; the package-selection workflow and join table do not exist yet.
- Preserve the existing distinction between:
  - community/rolling content;
  - verified/official/stable content.
- Reviewer and Verifier are merged into Moderator (owner decision 2026-10-29): a Moderator evaluates both quality/correctness and trust/source/publication eligibility.
- Content revisions and review notes already have schema support. This backlog does not approve additional schema changes; those still require an owner-approved decision.

## Collections / Thematic Curation

- If not already sufficiently captured, record that future `collections` / `collection_items` may provide a thematic curation/presentation layer across Learning, Articles, and Practice.
- Examples may include future collaborations or themed collections.
- Do not schedule this into Stage 6.

## Content Authoring Tool

- Preserve the existing direction:
  - Future dedicated authoring/editor application.
  - Separate codebase to avoid loading heavy editor/export dependencies for ordinary Arcivis visitors.
  - Shares Arcivis Supabase backend/auth.
  - Publishing writes directly into the shared `content`/`questions` tables rather than requiring manual export-then-upload.
  - Exact supported content types remain undecided.
- Do not expand the scope beyond what is already recorded.

## Content Authoring Tool (new idea, not previously scoped)

- A dedicated writing/editor tool — rich text (bold, etc.), math formula support, export to plain PDF, DOCX, and LaTeX-rendered PDF. Originally conceived to avoid manually formatting Word templates for practice questions.
- **Architecture direction agreed**: semi-separate. Built and maintained as its own codebase/app (so its heavier editor/export dependencies never load for regular Arcivis visitors who are just reading), but shares the same Supabase backend/auth — a user logs in once with their Arcivis account, and publishing from the tool writes directly into the same `content`/`questions` tables. Not a fully standalone tool requiring manual export-then-upload.
- Scope (which content types it covers) not yet decided.

## Technical Audit Findings (minor, unscheduled)

- View-count Sybil inflation accepted as low-stakes (anonymous session ids are self-generated; no rate limiting planned).
- KaTeX rendering is implemented in `ContentBody` for structured `math` nodes and in `InlineMath` for bank question strings. The old "math renders as plain text" finding is resolved.
- Guest accounts (deferred): time-limited guest accounts (e.g. 14 days) for trial use without full signup. Deferred — no design yet.
