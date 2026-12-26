-- 0036_bank_soal_pahamify_mini.sql
--
-- Phase 1 question bank: Pahamify-style items need a rich stimulus (Tiptap
-- doc with math, rendered by ContentBody) and per-distractor explanations.
-- Both nullable so existing rows keep working; text/options/explanation stay
-- plain strings with $latex$ inline markers rendered by InlineMath.

alter table public.question_bank
  add column if not exists stimulus_json jsonb null,
  add column if not exists option_explanations jsonb null;
