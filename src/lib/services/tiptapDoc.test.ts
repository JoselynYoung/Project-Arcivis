import { describe, expect, it } from 'vitest';
import { isEmptyDoc, normalizeDoc } from './tiptapDoc';

describe('normalizeDoc', () => {
	it('wraps a top-level image in a paragraph', () => {
		const out = normalizeDoc({
			type: 'doc',
			content: [{ type: 'image', attrs: { path: 'abc/1.png' } }]
		}) as unknown as { content: { type: string; content?: { type: string }[] }[] };
		expect(out.content[0].type).toBe('paragraph');
		expect(out.content[0].content?.[0].type).toBe('image');
	});

	it('wraps an image sitting directly in a list item', () => {
		const out = normalizeDoc({
			type: 'doc',
			content: [
				{
					type: 'bulletList',
					content: [
						{
							type: 'listItem',
							content: [{ type: 'image', attrs: { path: 'abc/1.png' } }]
						}
					]
				}
			]
		}) as unknown as {
			content: { content: { content: { type: string }[] }[] }[];
		};
		expect(out.content[0].content[0].content[0].type).toBe('paragraph');
	});

	it('leaves paragraph images and headings untouched', () => {
		const doc = {
			type: 'doc',
			content: [
				{ type: 'paragraph', content: [{ type: 'image', attrs: { path: 'abc/1.png' } }] },
				{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Halo' }] }
			]
		};
		expect(normalizeDoc(doc)).toEqual(doc);
	});

	it('falls back to an empty doc for non-doc input', () => {
		expect(normalizeDoc(null)).toEqual({ type: 'doc', content: [{ type: 'paragraph' }] });
		expect(normalizeDoc({ type: 'paragraph' })).toEqual({
			type: 'doc',
			content: [{ type: 'paragraph' }]
		});
	});
});

describe('isEmptyDoc', () => {
	it('treats empty paragraphs and whitespace as empty', () => {
		expect(isEmptyDoc({ type: 'doc', content: [{ type: 'paragraph' }] })).toBe(true);
		expect(
			isEmptyDoc({
				type: 'doc',
				content: [{ type: 'paragraph', content: [{ type: 'text', text: '   ' }] }]
			})
		).toBe(true);
	});

	it('detects text, image, and math as content', () => {
		const text = {
			type: 'doc',
			content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Halo' }] }]
		};
		const image = {
			type: 'doc',
			content: [{ type: 'paragraph', content: [{ type: 'image', attrs: { path: 'a/b.png' } }] }]
		};
		const math = {
			type: 'doc',
			content: [{ type: 'paragraph', content: [{ type: 'math', attrs: { latex: 'x^2' } }] }]
		};
		expect(isEmptyDoc(text)).toBe(false);
		expect(isEmptyDoc(image)).toBe(false);
		expect(isEmptyDoc(math)).toBe(false);
		expect(isEmptyDoc(null)).toBe(true);
	});
});

describe('sanitizeText', () => {
	it('drops unknown text keys and mark extras', () => {
		const out = normalizeDoc({
			type: 'doc',
			content: [
				{
					type: 'paragraph',
					content: [
						{
							type: 'text',
							text: 'Halo',
							extra: true,
							marks: [
								{ type: 'bold', extra: 1 },
								{ type: 'link', attrs: { href: 'https://x.id' } }
							]
						}
					]
				}
			]
		}) as unknown as { content: { content: Record<string, unknown>[] }[] };
		expect(out.content[0].content[0]).toEqual({
			type: 'text',
			text: 'Halo',
			marks: [{ type: 'bold' }, { type: 'link', attrs: { href: 'https://x.id' } }]
		});
	});
});

describe('lifts invalid quote children', () => {
	const para = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });

	it('lifts a heading out of a blockquote, keeping order', () => {
		const out = normalizeDoc({
			type: 'doc',
			content: [
				{
					type: 'blockquote',
					content: [
						para('Kutip'),
						{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Judul' }] },
						para('Lanjut')
					]
				}
			]
		}) as unknown as { content: { type: string; content?: unknown[] }[] };
		expect(out.content.map((node) => node.type)).toEqual(['blockquote', 'heading']);
		expect(out.content[0].content?.length).toBe(2);
	});

	it('lifts a list out and wraps a bare image in a paragraph', () => {
		const out = normalizeDoc({
			type: 'doc',
			content: [
				{
					type: 'blockquote',
					content: [
						{ type: 'bulletList', content: [{ type: 'listItem', content: [para('A')] }] },
						{ type: 'image', attrs: { path: 'a/b.png' } }
					]
				}
			]
		}) as unknown as {
			content: { type: string; content?: { type: string; content?: { type: string }[] }[] }[];
		};
		expect(out.content.map((node) => node.type)).toEqual(['blockquote', 'bulletList']);
		expect(out.content[0].content?.[0].content?.[0].type).toBe('image');
	});

	it('leaves a paragraph-only quote untouched', () => {
		const doc = {
			type: 'doc',
			content: [{ type: 'blockquote', content: [para('Saja')] }]
		};
		expect(normalizeDoc(doc)).toEqual(doc);
	});
});
