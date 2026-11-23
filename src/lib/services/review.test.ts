import { describe, it, expect } from 'vitest';
import { mapReviewRow, mapReviewNoteRow } from './review';

describe('mapReviewRow', () => {
	it('maps a queue row', () => {
		expect(
			mapReviewRow(
				{
					id: '11111111-1111-4111-8111-111111111111',
					title: 'Draft Bagus',
					type: 'article',
					updated_at: '2026-10-28T00:00:00.000Z',
					author_id: 'a1'
				},
				'Akun Uji A'
			)
		).toEqual({
			id: '11111111-1111-4111-8111-111111111111',
			title: 'Draft Bagus',
			type: 'article',
			authorName: 'Akun Uji A',
			updatedAt: '2026-10-28T00:00:00.000Z'
		});
	});

	it('falls back without an author', () => {
		expect(
			mapReviewRow(
				{
					id: 'x',
					title: 'T',
					type: 'learning',
					updated_at: '2026-10-28T00:00:00.000Z',
					author_id: null
				},
				null
			).authorName
		).toBe('Penulis anonim');
	});
});

describe('mapReviewNoteRow', () => {
	it('maps a note with message and quote', () => {
		expect(
			mapReviewNoteRow(
				{
					id: 'n1',
					decision: 'revisi',
					message: 'Perbaiki definisi.',
					quote: 'Fotosintesis adalah',
					created_at: '2026-11-23T00:00:00.000Z',
					reviewer_id: 'm1'
				},
				'Mod Andi'
			)
		).toEqual({
			id: 'n1',
			decision: 'revisi',
			message: 'Perbaiki definisi.',
			quote: 'Fotosintesis adalah',
			reviewerName: 'Mod Andi',
			createdAt: '2026-11-23T00:00:00.000Z'
		});
	});

	it('falls back on nulls', () => {
		const note = mapReviewNoteRow(
			{
				id: 'n2',
				decision: 'ditolak',
				message: null,
				quote: null,
				created_at: '2026-11-23T00:00:00.000Z',
				reviewer_id: null
			},
			null
		);
		expect(note.message).toBe('');
		expect(note.quote).toBe('');
		expect(note.reviewerName).toBe('Moderator');
	});
});
