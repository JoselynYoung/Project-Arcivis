// Tiptap document helpers — keeps editor output inside the DB validator
// contract (migrations 0028/0031/0032) before it reaches the database.
//
// The validator is strict: images must be exactly {type,attrs:{path}} and may
// only sit inside paragraph/heading; links exactly {type,attrs:{href}}.
// normalizeDoc repairs the two shapes Tiptap can produce that the trigger
// rejects (a top-level or list-level image block), so a valid edit can never
// fail on structural grounds.
import type { Json } from '#lib/types/database.types';

interface DocNode {
	type: string;
	attrs?: Record<string, unknown>;
	content?: DocNode[];
	text?: string;
	marks?: { type: string; attrs?: Record<string, unknown> }[];
	[key: string]: unknown;
}

function isDocNode(value: unknown): value is DocNode {
	if (typeof value !== 'object' || value === null) return false;
	if (!('type' in value)) return false;
	return typeof value.type === 'string';
}

// Drop keys the DB trigger rejects (text: only type/text/marks; marks: only
// type/attrs). Tiptap v3 getJSON is already clean, but autosave round-trips
// and future extensions must never fail a save on structural grounds.
function sanitizeText(node: DocNode): void {
	if (Array.isArray(node.marks)) {
		node.marks = node.marks
			.filter((mark) => mark && typeof mark.type === 'string')
			.map((mark) => (mark.attrs ? { type: mark.type, attrs: mark.attrs } : { type: mark.type }));
		if (node.marks.length === 0) delete node.marks;
	}
	for (const key of Object.keys(node)) {
		if (key !== 'type' && key !== 'text' && key !== 'marks') delete node[key];
	}
}

// DB trigger only accepts paragraphs inside blockquotes, but the editor can
// nest headings/lists/quotes in them (e.g. quoting a selection that holds a
// heading). Repair by lifting: paragraphs stay quoted, anything else moves
// out as a sibling in order — nothing is dropped, heading levels survive.
function normalizeStructure(node: DocNode, parentType: string): void {
	if (!Array.isArray(node.content)) return;
	const out: DocNode[] = [];
	for (const child of node.content) {
		if (!isDocNode(child)) {
			out.push(child);
			continue;
		}
		if (child.type === 'text') sanitizeText(child);
		if (child.type === 'image' && parentType !== 'paragraph' && parentType !== 'heading') {
			out.push({ type: 'paragraph', content: [child] });
			continue;
		}
		normalizeStructure(child, child.type);
		if (child.type === 'blockquote' && Array.isArray(child.content)) {
			const paras = child.content.filter(
				(c): c is DocNode => isDocNode(c) && c.type === 'paragraph'
			);
			if (paras.length > 0) out.push({ ...child, content: paras });
			for (const rest of child.content) {
				if (isDocNode(rest) && rest.type === 'paragraph') continue;
				if (isDocNode(rest) && rest.type === 'image') {
					out.push({ type: 'paragraph', content: [rest] });
				} else if (isDocNode(rest)) {
					out.push(rest);
				}
			}
			continue;
		}
		out.push(child);
	}
	node.content = out;
}

// Wrap stray image blocks in paragraphs; lift invalid quote children out;
// returns a plain-JSON doc.
export function normalizeDoc(input: unknown): Json {
	const clone = structuredClone(input) as DocNode;
	if (!isDocNode(clone) || clone.type !== 'doc' || !Array.isArray(clone.content)) {
		return { type: 'doc', content: [{ type: 'paragraph' }] } as unknown as Json;
	}
	normalizeStructure(clone, 'doc');
	return clone as unknown as Json;
}

function hasVisibleText(node: DocNode): boolean {
	if (typeof node.text === 'string' && node.text.trim().length > 0) return true;
	if (node.type === 'image' || node.type === 'math') return true;
	return (
		Array.isArray(node.content) &&
		node.content.some((child) => isDocNode(child) && hasVisibleText(child))
	);
}

// True when the doc holds no text, image, or math.
export function isEmptyDoc(input: unknown): boolean {
	if (!isDocNode(input) || input.type !== 'doc' || !Array.isArray(input.content)) return true;
	return !input.content.some((child) => isDocNode(child) && hasVisibleText(child));
}
