import { describe, expect, it } from 'vitest';
import { BUNDLE_FORMAT_VERSION, validateBundleManifest } from './bundle';

const valid = {
	formatVersion: 1,
	title: 'Fotosintesis',
	description: 'Rangkuman',
	contentMarkdown: '# Halo\n\nIsi materi.',
	questions: [
		{
			text: 'Apa itu klorofil?',
			options: ['Pigmen hijau', 'Akar', 'Batang'],
			correctIndex: 0,
			difficulty: 'Mudah'
		}
	]
};

describe('validateBundleManifest', () => {
	it('accepts a valid manifest', () => {
		const { data, error } = validateBundleManifest(valid);
		expect(error).toBeNull();
		expect(data?.title).toBe('Fotosintesis');
		expect(data?.questions).toHaveLength(1);
		expect(data?.contentType).toBe('article');
	});

	it('keeps learning content type from the bundle', () => {
		const { data, error } = validateBundleManifest({ ...valid, contentType: 'learning' });
		expect(error).toBeNull();
		expect(data?.contentType).toBe('learning');
	});

	it('rejects unknown format versions', () => {
		const { data, error } = validateBundleManifest({ ...valid, formatVersion: 2 });
		expect(data).toBeNull();
		expect(error).toContain('tidak didukung');
	});

	it('rejects non-object manifests', () => {
		expect(validateBundleManifest(null).error).not.toBeNull();
		expect(validateBundleManifest('teks').error).not.toBeNull();
		expect(validateBundleManifest([1]).error).not.toBeNull();
	});

	it('rejects empty title and empty body', () => {
		expect(validateBundleManifest({ ...valid, title: '  ' }).error).toContain('Judul');
		expect(validateBundleManifest({ ...valid, contentMarkdown: '' }).error).toContain('Isi');
	});

	it('rejects questions with fewer than two options', () => {
		const { error } = validateBundleManifest({
			...valid,
			questions: [{ text: 'T?', options: ['Satu'], correctIndex: 0 }]
		});
		expect(error).toContain('dua pilihan');
	});

	it('rejects out-of-range answer keys and bad difficulty', () => {
		const badKey = validateBundleManifest({
			...valid,
			questions: [{ text: 'T?', options: ['A', 'B'], correctIndex: 5 }]
		});
		expect(badKey.error).toContain('kunci jawaban');
		const badDifficulty = validateBundleManifest({
			...valid,
			questions: [{ text: 'T?', options: ['A', 'B'], correctIndex: 0, difficulty: 'Gampang' }]
		});
		expect(badDifficulty.error).toContain('kesulitan');
	});

	it('uses the current format version constant', () => {
		expect(BUNDLE_FORMAT_VERSION).toBe(1);
	});
});
