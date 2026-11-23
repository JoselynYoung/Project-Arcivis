// Bundle Ingest — mainApp side of the Naskah pipeline.
//
// Naskah (companion app, not yet built) emits `.naskah` bundles whose
// `manifest.json` matches BundleManifest below. This module validates the
// manifest with the same rules as the web composer, then imports it through
// the existing contribution services — so the database triggers stay the
// single authority and no per-format translator is needed.
import {
	buildDraftBody,
	createEmptyDraft,
	finalizeDraft,
	type ContributionType
} from './contributions';
import { submitBankQuestion } from './bank';
import type { Json } from '#lib/types/database.types';

// Only version mainApp understands (see NASKAH-BLUEPRINT.md §6).
export const BUNDLE_FORMAT_VERSION = 1;

const DIFFICULTIES = ['Mudah', 'Sedang', 'Sulit'];

export interface BundleQuestion {
	text: string;
	options: string[];
	correctIndex: number;
	explanation?: string;
	topic?: string;
	difficulty?: string;
}

export interface BundleManifest {
	formatVersion: number;
	title: string;
	description?: string;
	subjectId?: string | null;
	tagIds?: string[];
	contentType?: ContributionType;
	contentMarkdown: string;
	questions?: BundleQuestion[];
}

// Boundary assertion for untrusted bundle data (parsed JSON, file contents).
function asRecord(value: unknown): Record<string, unknown> | null {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
	return value as Record<string, unknown>;
}

// Pure validation — unit-tested, no network.
export function validateBundleManifest(input: unknown): {
	data: BundleManifest | null;
	error: string | null;
} {
	const rec = asRecord(input);
	if (!rec) return { data: null, error: 'Manifest bundle tidak valid.' };
	if (rec.formatVersion !== BUNDLE_FORMAT_VERSION) {
		return {
			data: null,
			error: `Versi bundle ${String(rec.formatVersion)} tidak didukung (didukung: ${BUNDLE_FORMAT_VERSION}).`
		};
	}
	const title = typeof rec.title === 'string' ? rec.title.trim() : '';
	if (title.length === 0) return { data: null, error: 'Judul tidak boleh kosong.' };
	if (title.length > 200)
		return { data: null, error: 'Judul terlalu panjang (maksimal 200 karakter).' };

	const contentMarkdown = typeof rec.contentMarkdown === 'string' ? rec.contentMarkdown : '';
	try {
		buildDraftBody(contentMarkdown);
	} catch {
		return { data: null, error: 'Isi tulisan tidak boleh kosong.' };
	}

	const rawQuestions = rec.questions ?? [];
	if (!Array.isArray(rawQuestions)) return { data: null, error: 'Daftar soal tidak valid.' };
	const questions: BundleQuestion[] = [];
	for (const [index, rawItem] of rawQuestions.entries()) {
		const raw = asRecord(rawItem);
		if (!raw) return { data: null, error: `Soal #${index + 1} tidak valid.` };
		const text = typeof raw.text === 'string' ? raw.text.trim() : '';
		if (text.length === 0)
			return { data: null, error: `Soal #${index + 1}: teks soal tidak boleh kosong.` };
		const options = Array.isArray(raw.options)
			? raw.options.filter(
					(option): option is string => typeof option === 'string' && option.trim().length > 0
				)
			: [];
		if (options.length < 2)
			return { data: null, error: `Soal #${index + 1}: minimal dua pilihan jawaban.` };
		if (
			!Number.isInteger(raw.correctIndex) ||
			(raw.correctIndex as number) < 0 ||
			(raw.correctIndex as number) >= options.length
		) {
			return { data: null, error: `Soal #${index + 1}: kunci jawaban tidak valid.` };
		}
		const difficulty = typeof raw.difficulty === 'string' ? raw.difficulty : 'Sedang';
		if (!DIFFICULTIES.includes(difficulty)) {
			return { data: null, error: `Soal #${index + 1}: tingkat kesulitan tidak valid.` };
		}
		questions.push({
			text,
			options,
			correctIndex: raw.correctIndex as number,
			explanation: typeof raw.explanation === 'string' ? raw.explanation : '',
			topic: typeof raw.topic === 'string' ? raw.topic : '',
			difficulty
		});
	}

	return {
		data: {
			formatVersion: BUNDLE_FORMAT_VERSION,
			title,
			description: typeof rec.description === 'string' ? rec.description : '',
			subjectId: typeof rec.subjectId === 'string' ? rec.subjectId : null,
			tagIds: Array.isArray(rec.tagIds)
				? rec.tagIds.filter((id): id is string => typeof id === 'string')
				: [],
			contentType: rec.contentType === 'learning' ? 'learning' : 'article',
			contentMarkdown,
			questions
		},
		error: null
	};
}

// Full import — needs a signed-in contributor; exercised end-to-end once a
// bundle producer (Naskah) exists. Validation errors surface before any write.
export async function importBundle(input: unknown): Promise<{
	data: { contentId: string; questionIds: string[] } | null;
	error: string | null;
}> {
	const { data: manifest, error: validationError } = validateBundleManifest(input);
	if (!manifest) return { data: null, error: validationError };

	const draft = await createEmptyDraft(manifest.contentType ?? 'article');
	if (draft.error || !draft.data)
		return { data: null, error: draft.error ?? 'Gagal membuat draft.' };

	let body: Json;
	try {
		body = buildDraftBody(manifest.contentMarkdown);
	} catch {
		return { data: null, error: 'Isi tulisan tidak boleh kosong.' };
	}

	const { error: finalizeError } = await finalizeDraft({
		id: draft.data.id,
		type: manifest.contentType ?? 'article',
		title: manifest.title,
		subjectId: manifest.subjectId ?? null,
		description: manifest.description ?? '',
		body,
		coverUrl: null,
		tagIds: manifest.tagIds ?? []
	});
	if (finalizeError) return { data: null, error: finalizeError };

	const questionIds: string[] = [];
	for (const question of manifest.questions ?? []) {
		const submitted = await submitBankQuestion({
			subjectId: manifest.subjectId ?? null,
			topic: question.topic ?? '',
			difficulty: question.difficulty ?? 'Sedang',
			text: question.text,
			options: question.options,
			correctIndex: question.correctIndex,
			explanation: question.explanation ?? ''
		});
		if (submitted.error || !submitted.data) {
			return { data: null, error: submitted.error ?? 'Gagal mengimpor soal.' };
		}
		questionIds.push(submitted.data.id);
	}

	return { data: { contentId: draft.data.id, questionIds }, error: null };
}
