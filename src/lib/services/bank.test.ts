import { describe, it, expect } from 'vitest';
import { mapBankRow } from './bank';

function row(overrides = {}) {
	return {
		id: 'b1',
		text: '2 + 2?',
		options: ['3', '4'],
		difficulty: 'Mudah',
		topic: 'Aritmetika',
		subject: { name: 'Matematika' },
		author_id: 'a1',
		status: 'diverifikasi',
		created_at: '2026-10-28T00:00:00.000Z',
		...overrides
	};
}

describe('mapBankRow', () => {
	it('maps a valid row', () => {
		expect(mapBankRow(row(), 'Akun Uji A')).toEqual({
			id: 'b1',
			text: '2 + 2?',
			stimulus: null,
			options: ['3', '4'],
			optionExplanations: [],
			difficulty: 'Mudah',
			topic: 'Aritmetika',
			subject: 'Matematika',
			authorName: 'Akun Uji A',
			status: 'diverifikasi',
			createdAt: '2026-10-28T00:00:00.000Z'
		});
	});

	it('maps stimulus and per-option explanations', () => {
		const stimulus = { type: 'doc', content: [{ type: 'paragraph' }] };
		const mapped = mapBankRow(
			row({ stimulus_json: stimulus, option_explanations: ['Karena 2+2=4', ''] }),
			null
		);
		expect(mapped.stimulus).toEqual(stimulus);
		expect(mapped.optionExplanations).toEqual(['Karena 2+2=4', '']);
	});

	it('falls back on malformed option explanations', () => {
		expect(mapBankRow(row({ option_explanations: ['ok', 1] }), null).optionExplanations).toEqual(
			[]
		);
	});

	it('throws on non-string options', () => {
		expect(() => mapBankRow(row({ options: ['a', 1] }), null)).toThrow('BLOCKER');
	});

	it('falls back on missing subject and author', () => {
		const mapped = mapBankRow(row({ subject: null, author_id: null }), null);
		expect(mapped.subject).toBe('Umum');
		expect(mapped.authorName).toBe('Penulis anonim');
	});
});
