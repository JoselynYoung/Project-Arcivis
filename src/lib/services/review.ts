import { supabase } from './supabaseClient';
import { getAuthorNames } from './authorNames';

export type ReviewDecision = 'diverifikasi' | 'draft' | 'revisi' | 'ditolak';

export interface ReviewItem {
	id: string;
	title: string;
	type: string;
	authorName: string;
	updatedAt: string;
}

interface ReviewRow {
	id: string;
	title: string;
	type: string;
	updated_at: string;
	author_id: string | null;
}

export function mapReviewRow(row: ReviewRow, authorName: string | null | undefined): ReviewItem {
	return {
		id: row.id,
		title: row.title,
		type: row.type,
		authorName: authorName ?? 'Penulis anonim',
		updatedAt: row.updated_at
	};
}

export async function getReviewQueue(): Promise<{
	data: ReviewItem[];
	error: string | null;
}> {
	const { data, error } = await supabase
		.from('content')
		.select('id, title, type, updated_at, author_id')
		.eq('status', 'direview')
		.order('updated_at', { ascending: true });

	if (error) {
		return { data: [], error: error.message };
	}

	const rows = (data ?? []) as unknown as ReviewRow[];
	const names = await getAuthorNames(rows.map((row) => row.author_id));
	return {
		data: rows.map((row) => mapReviewRow(row, names.get(row.author_id ?? '') ?? null)),
		error: null
	};
}

export async function submitForReview(id: string): Promise<{ error: string | null }> {
	const {
		data: { user }
	} = await supabase.auth.getUser();
	if (!user) return { error: 'Not signed in' };

	const { error } = await supabase
		.from('content')
		.update({ status: 'direview' })
		.eq('id', id)
		.eq('author_id', user.id)
		.in('status', ['draft', 'revisi']);

	return { error: error?.message ?? null };
}

export async function decideReview(
	id: string,
	decision: ReviewDecision,
	note?: { message?: string; quote?: string }
): Promise<{ error: string | null }> {
	const {
		data: { user }
	} = await supabase.auth.getUser();
	if (!user) return { error: 'Not signed in' };

	const { error } = await supabase
		.from('content')
		.update({ status: decision })
		.eq('id', id)
		.eq('status', 'direview');

	if (error) return { error: error.message };
	if (note && (note.message?.trim() || note.quote?.trim())) {
		return addReviewNote(id, decision, note);
	}
	return { error: null };
}

export interface ReviewNote {
	id: string;
	decision: string;
	message: string;
	quote: string;
	reviewerName: string;
	createdAt: string;
}

interface ReviewNoteRow {
	id: string;
	decision: string;
	message: string | null;
	quote: string | null;
	created_at: string;
	reviewer_id: string | null;
}

export function mapReviewNoteRow(
	row: ReviewNoteRow,
	reviewerName: string | null | undefined
): ReviewNote {
	return {
		id: row.id,
		decision: row.decision,
		message: row.message ?? '',
		quote: row.quote ?? '',
		reviewerName: reviewerName ?? 'Moderator',
		createdAt: row.created_at
	};
}

export async function getReviewNotes(contentId: string): Promise<{
	data: ReviewNote[];
	error: string | null;
}> {
	const { data, error } = await supabase
		.from('review_notes')
		.select('id, decision, message, quote, created_at, reviewer_id')
		.eq('content_id', contentId)
		.order('created_at', { ascending: false });

	if (error) return { data: [], error: error.message };
	const rows = (data ?? []) as unknown as ReviewNoteRow[];
	const names = await getAuthorNames(rows.map((row) => row.reviewer_id));
	return {
		data: rows.map((row) => mapReviewNoteRow(row, names.get(row.reviewer_id ?? '') ?? null)),
		error: null
	};
}

export async function addReviewNote(
	contentId: string,
	decision: ReviewDecision,
	note: { message?: string; quote?: string }
): Promise<{ error: string | null }> {
	const message = (note.message ?? '').trim().slice(0, 2000);
	const quote = (note.quote ?? '').trim().slice(0, 2000);
	if (!message && !quote) return { error: null };

	const {
		data: { user }
	} = await supabase.auth.getUser();
	if (!user) return { error: 'Not signed in' };

	const { error } = await supabase.from('review_notes').insert({
		content_id: contentId,
		reviewer_id: user.id,
		decision,
		message,
		quote
	});
	return { error: error?.message ?? null };
}
