-- 0035_review_notes.sql
--
-- Moderators decide (approve/revise/reject) but could not explain why, and
-- authors could not see which part was criticized. review_notes stores one
-- optional note per decision: the decision itself, an optional message, and
-- an optional verbatim quote of the criticized passage (the honest minimal
-- anchor — real node-range anchoring is a separate project).

create table public.review_notes (
	id uuid primary key default gen_random_uuid(),
	content_id uuid not null references public.content(id) on delete cascade,
	reviewer_id uuid references public.profiles(id) on delete set null,
	decision text not null check (decision in ('diverifikasi', 'revisi', 'ditolak', 'draft')),
	message text not null default '',
	quote text not null default '',
	created_at timestamptz not null default now(),
	constraint review_notes_nonempty check (message <> '' or quote <> '')
);

create index idx_review_notes_content_id on public.review_notes(content_id);

alter table public.review_notes enable row level security;

-- SELECT: visible wherever the parent content is visible.
create policy "review_notes_select_visible"
	on public.review_notes
	for select
	using (
		exists (
			select 1 from public.content c
			where c.id = review_notes.content_id
				and (c.status = 'diverifikasi' or c.author_id = auth.uid())
		)
		or exists (
			select 1 from public.profiles
			where id = auth.uid() and role in ('moderator', 'admin')
		)
	);

-- INSERT: moderators only; message/quote validated client-side (one required).
create policy "review_notes_insert_moderator"
	on public.review_notes
	for insert
	with check (
		exists (
			select 1 from public.profiles
			where id = auth.uid() and role in ('moderator', 'admin')
		)
		and reviewer_id = auth.uid()
	);

-- No UPDATE/DELETE: notes are an immutable decision trail.
