import { supabase } from './supabaseClient';
import type { Json } from '#lib/types/database.types';

export type ContributionType = 'article' | 'learning';

export interface ContributionDraft {
	type: ContributionType;
	title: string;
	subjectId: string | null;
	description: string;
	bodyText: string;
	coverFile?: File | null;
	tagIds?: string[];
}

// Markdown-lite to Tiptap v1: blank line = block break; `# `..`###### `
// headings (levels 1-6, validator 0031); `> ` quote lines merge into one blockquote;
// `- ` and `1. ` list items merge into bullet/ordered lists;
// `![alt](path)` image lines; `$$latex$$` own-line math; `**bold**` and `*italic*`
// inline marks (`\*` stays literal). Validator accepts exactly these shapes.
interface TextLeaf {
	type: 'text';
	text: string;
	marks?: { type: string; attrs?: Record<string, string> }[];
}

type InlineNode = TextLeaf | { type: 'math'; attrs: { latex: string } };

const INLINE_PATTERN =
	/`[^`\n]+`|__[^_\n]+__|~~[^~\n]+~~|\[[^\]\n]+\]\([^)\s\n]+\)|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\$\$[^$\n]+\$\$|\$[^$\n]+\$/g;

function pushText(leaves: InlineNode[], text: string): void {
	const cleaned = text.replace(/\\\*/g, '*');
	if (cleaned.length === 0) return;
	const last = leaves[leaves.length - 1];
	if (last && last.type === 'text' && !last.marks) {
		last.text += cleaned;
	} else {
		leaves.push({ type: 'text', text: cleaned });
	}
}

function parseInline(text: string): InlineNode[] {
	const leaves: InlineNode[] = [];
	const pattern = new RegExp(INLINE_PATTERN.source, 'g');
	let last = 0;
	let match: RegExpExecArray | null;
	while ((match = pattern.exec(text)) !== null) {
		if (match.index > last) pushText(leaves, text.slice(last, match.index));
		const token = match[0];
		if (token.startsWith('`')) {
			leaves.push({ type: 'text', text: token.slice(1, -1), marks: [{ type: 'code' }] });
		} else if (token.startsWith('__')) {
			leaves.push({ type: 'text', text: token.slice(2, -2), marks: [{ type: 'underline' }] });
		} else if (token.startsWith('~~')) {
			leaves.push({ type: 'text', text: token.slice(2, -2), marks: [{ type: 'strike' }] });
		} else if (token.startsWith('[')) {
			const closeBracket = token.indexOf('](');
			const label = token.slice(1, closeBracket);
			const href = token.slice(closeBracket + 2, -1);
			if (isSafeHref(href)) {
				leaves.push({ type: 'text', text: label, marks: [{ type: 'link', attrs: { href } }] });
			} else {
				pushText(leaves, token);
			}
		} else if (token.startsWith('**')) {
			leaves.push({ type: 'text', text: token.slice(2, -2), marks: [{ type: 'bold' }] });
		} else if (token.startsWith('*')) {
			leaves.push({ type: 'text', text: token.slice(1, -1), marks: [{ type: 'italic' }] });
		} else {
			const latex = token.replace(/^\${1,2}|\${1,2}$/g, '').trim();
			if (latex.length > 0) {
				leaves.push({ type: 'math', attrs: { latex } });
			} else {
				pushText(leaves, token);
			}
		}
		last = match.index + token.length;
	}
	if (last < text.length) pushText(leaves, text.slice(last));
	return leaves.filter((leaf) => leaf.type !== 'text' || leaf.text.length > 0);
}

// Mirror of the href rule in migration 0032: unsafe links stay literal text.
function isSafeHref(href: string): boolean {
	if (href.length === 0 || href.length > 2000 || href.includes(' ')) return false;
	const lower = href.toLowerCase();
	if (lower.startsWith('javascript:')) return false;
	return lower.startsWith('http://') || lower.startsWith('https://') || href.startsWith('/');
}

interface BlockNode {
	type: string;
	content?: unknown[];
	attrs?: Record<string, unknown>;
}

const HEADING_MATCH = /^(#{1,6})\s+(.*)$/;
const QUOTE_MATCH = /^>\s?(.*)$/;
const LIST_MATCH = /^(?:-|•|\*|\d+[.)]|[\p{L}][.)])\s+(.*)$/u;
const IMAGE_MATCH = /^!\[([^\]]*)\]\(([^)]+)\)$/;
const MATH_MATCH = /^\$\$(.+)\$\$$/;

export function buildDraftBody(text: string): Json {
	const lines = text.split('\n');
	const content: BlockNode[] = [];
	let quoteBuffer: InlineNode[][] = [];
	let listBuffer: { ordered: boolean; items: InlineNode[][] } | null = null;

	const flushQuote = () => {
		if (quoteBuffer.length > 0) {
			content.push({
				type: 'blockquote',
				content: quoteBuffer.map((leaves) => ({ type: 'paragraph', content: leaves }))
			});
			quoteBuffer = [];
		}
		if (listBuffer) {
			const { ordered, items } = listBuffer;
			content.push({
				type: ordered ? 'orderedList' : 'bulletList',
				content: items.map((leaves) => ({
					type: 'listItem',
					content: [{ type: 'paragraph', content: leaves }]
				}))
			});
			listBuffer = null;
		}
	};

	for (const rawLine of lines) {
		const line = rawLine.trim();
		if (line.length === 0) {
			flushQuote();
			continue;
		}

		const heading = HEADING_MATCH.exec(line);
		if (heading) {
			flushQuote();
			content.push({
				type: 'heading',
				attrs: { level: heading[1].length },
				content: parseInline(heading[2])
			});
			continue;
		}

		const quote = QUOTE_MATCH.exec(line);
		if (quote) {
			if (listBuffer) flushQuote();
			quoteBuffer.push(parseInline(quote[1]));
			continue;
		}

		const list = LIST_MATCH.exec(line);
		if (list) {
			const ordered = /^(?:\d+|[\p{L}])[.)]/u.test(line);
			if (listBuffer && listBuffer.ordered !== ordered) flushQuote();
			if (!listBuffer) {
				listBuffer = { ordered, items: [] };
			}
			listBuffer.items.push(parseInline(list[1]));
			continue;
		}

		const image = IMAGE_MATCH.exec(line);
		if (image) {
			flushQuote();
			content.push({
				type: 'paragraph',
				content: [{ type: 'image', attrs: { path: image[2].trim() } }]
			});
			continue;
		}

		const math = MATH_MATCH.exec(line);
		if (math && math[1].trim().length > 0) {
			flushQuote();
			content.push({
				type: 'paragraph',
				content: [{ type: 'math', attrs: { latex: math[1].trim() } }]
			});
			continue;
		}

		flushQuote();
		content.push({ type: 'paragraph', content: parseInline(line) });
	}
	flushQuote();

	if (content.length === 0) {
		throw new Error('BLOCKER: contribution body has no paragraphs');
	}

	return { type: 'doc', content } as unknown as Json;
}

export async function getPublicTags(): Promise<{
	data: { id: string; name: string }[];
	error: string | null;
}> {
	const { data, error } = await supabase.from('tags').select('id, name').order('name');
	if (error) return { data: [], error: error.message };
	const rows = (data ?? []) as unknown as { id: string; name: string }[];
	return { data: rows.filter((row) => typeof row.name === 'string'), error: null };
}

export async function createTag(
	name: string
): Promise<{ data: { id: string } | null; error: string | null }> {
	const trimmed = name.trim();
	if (!trimmed) return { data: null, error: 'Nama tag tidak boleh kosong.' };
	const slug = trimmed
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/(^-|-$)/g, '');
	if (!slug) return { data: null, error: 'Nama tag harus mengandung huruf atau angka.' };
	const { data, error } = await supabase
		.from('tags')
		.insert({ name: trimmed, slug })
		.select('id')
		.single();
	if (error) return { data: null, error: error.message };
	const row = data as unknown as { id: string };
	return { data: { id: row.id }, error: null };
}

const COVER_BUCKET = 'content-covers';
const BODY_BUCKET = 'content-body-assets';

function randomFileName(originalName: string): string {
	const ext = originalName.split('.').pop()?.toLowerCase() ?? 'png';
	const safeExt = ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext) ? ext : 'png';
	const rand = Math.random().toString(36).slice(2, 10);
	return `${Date.now()}-${rand}.${safeExt}`;
}

export function validateImageFile(file: File): string | null {
	if (!file.type.startsWith('image/')) return 'File harus berupa gambar.';
	if (file.size > 2 * 1024 * 1024) return 'Ukuran gambar maksimal 2MB.';
	return null;
}

export async function uploadCover(
	file: File,
	userId: string
): Promise<{ data: string | null; error: string | null }> {
	const invalid = validateImageFile(file);
	if (invalid) return { data: null, error: invalid };
	const path = `${userId}/${randomFileName(file.name)}`;
	const { error } = await supabase.storage.from(COVER_BUCKET).upload(path, file);
	if (error) return { data: null, error: error.message };
	const { data } = supabase.storage.from(COVER_BUCKET).getPublicUrl(path);
	return { data: data.publicUrl, error: null };
}

export async function uploadBodyImage(
	file: File,
	contentId: string
): Promise<{ data: string | null; error: string | null }> {
	const invalid = validateImageFile(file);
	if (invalid) return { data: null, error: invalid };
	const path = `${contentId}/${randomFileName(file.name)}`;
	const { error } = await supabase.storage.from(BODY_BUCKET).upload(path, file);
	if (error) return { data: null, error: error.message };
	return { data: path, error: null };
}

export async function createEmptyDraft(
	type: ContributionType
): Promise<{ data: { id: string } | null; error: string | null }> {
	const {
		data: { user }
	} = await supabase.auth.getUser();
	if (!user) return { data: null, error: 'Not signed in' };
	const { data, error } = await supabase
		.from('content')
		.insert({
			type,
			title: 'Tanpa judul',
			body: { type: 'doc', content: [{ type: 'paragraph' }] },
			editor_schema_version: 1,
			status: 'draft',
			author_id: user.id
		})
		.select('id')
		.single();
	if (error) return { data: null, error: error.message };
	const row = data as unknown as { id: string };
	return { data: { id: row.id }, error: null };
}

export interface FinalizeInput {
	id: string;
	type: ContributionType;
	title: string;
	subjectId: string | null;
	description: string;
	bodyText: string;
	coverUrl: string | null;
	tagIds: string[];
}

export async function finalizeDraft(input: FinalizeInput): Promise<{ error: string | null }> {
	const title = input.title.trim();
	if (title.length === 0) return { error: 'Judul tidak boleh kosong.' };
	if (title.length > 200) return { error: 'Judul terlalu panjang (maksimal 200 karakter).' };

	let body: Json;
	try {
		body = buildDraftBody(input.bodyText);
	} catch {
		return { error: 'Isi tulisan tidak boleh kosong.' };
	}

	const { error } = await supabase
		.from('content')
		.update({
			type: input.type,
			title,
			subject_id: input.subjectId,
			description: input.description.trim() || null,
			body: body as Json,
			cover_image: input.coverUrl
		})
		.eq('id', input.id);

	if (error) return { error: error.message };

	if (input.tagIds.length > 0) {
		const { error: tagError } = await supabase
			.from('content_tags')
			.insert(input.tagIds.map((tagId) => ({ content_id: input.id, tag_id: tagId })));
		if (tagError) return { error: tagError.message };
	}

	return { error: null };
}

export async function submitContribution(
	draft: ContributionDraft
): Promise<{ data: { id: string } | null; error: string | null }> {
	const title = draft.title.trim();

	if (title.length === 0) {
		return { data: null, error: 'Judul tidak boleh kosong.' };
	}

	if (title.length > 200) {
		return { data: null, error: 'Judul terlalu panjang (maksimal 200 karakter).' };
	}

	let body: Json;
	try {
		body = buildDraftBody(draft.bodyText);
	} catch {
		return {
			data: null,
			error: 'Isi tulisan tidak boleh kosong.'
		};
	}

	const {
		data: { user }
	} = await supabase.auth.getUser();
	if (!user) return { data: null, error: 'Not signed in' };

	let coverUrl: string | null = null;
	if (draft.coverFile) {
		const uploaded = await uploadCover(draft.coverFile, user.id);
		if (uploaded.error) return { data: null, error: uploaded.error };
		coverUrl = uploaded.data;
	}

	const { data, error } = await supabase
		.from('content')
		.insert({
			type: draft.type,
			title,
			subject_id: draft.subjectId,
			description: draft.description.trim() || null,
			body: body as Json,
			cover_image: coverUrl,
			editor_schema_version: 1,
			status: 'draft',
			author_id: user.id
		})
		.select('id')
		.single();

	if (error) {
		return { data: null, error: error.message };
	}

	const row = data as unknown as { id: string };
	const tagIds = draft.tagIds ?? [];
	if (tagIds.length > 0) {
		const { error: tagError } = await supabase
			.from('content_tags')
			.insert(tagIds.map((tagId) => ({ content_id: row.id, tag_id: tagId })));
		if (tagError) return { data: { id: row.id }, error: tagError.message };
	}

	return { data: { id: row.id }, error: null };
}
export interface MyContribution {
	id: string;
	title: string;
	type: ContributionType;
	status: 'draft' | 'direview' | 'diverifikasi' | 'revisi' | 'ditolak';
	subject: string;
	tags: string[];
	updatedAt: string;
}

interface MyContributionRow {
	id: string;
	title: string;
	type: string;
	status: string;
	updated_at: string;
	subject: { name: string } | null;
	content_tags: { tags: { name: string } | null }[];
}

export function mapMyContributionRow(row: MyContributionRow): MyContribution {
	return {
		id: row.id,
		title: row.title,
		type: row.type === 'learning' ? 'learning' : 'article',
		status:
			row.status === 'direview' ||
			row.status === 'diverifikasi' ||
			row.status === 'revisi' ||
			row.status === 'ditolak'
				? row.status
				: 'draft',
		subject: row.subject?.name ?? 'Umum',
		tags: row.content_tags.map((entry) => entry.tags?.name ?? '').filter((name) => name !== ''),
		updatedAt: row.updated_at
	};
}

export async function getMyContributions(): Promise<{
	data: MyContribution[];
	error: string | null;
}> {
	const {
		data: { user }
	} = await supabase.auth.getUser();
	if (!user) return { data: [], error: null };

	const { data, error } = await supabase
		.from('content')
		.select('id, title, type, status, updated_at, subject:subjects(name), content_tags(tags(name))')
		.eq('author_id', user.id)
		.in('type', ['article', 'learning'])
		.order('updated_at', { ascending: false });

	if (error) return { data: [], error: error.message };
	return {
		data: ((data ?? []) as unknown as MyContributionRow[]).map(mapMyContributionRow),
		error: null
	};
}
