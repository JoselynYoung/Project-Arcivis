<script lang="ts">
	import { onMount } from 'svelte';
	import { Editor, type Content } from '@tiptap/core';
	import StarterKit from '@tiptap/starter-kit';
	import TiptapImage from '@tiptap/extension-image';
	import Placeholder from '@tiptap/extension-placeholder';
	import Link from '@tiptap/extension-link';
	import { Node } from '@tiptap/core';
	import type { Json } from '#lib/types/database.types';

	// Image stores the private Storage path in `attrs.path` (DB validator
	// 0028/0031: exactly one `path` key, no alt/title). Rendered as <img src>.
	const BodyImage = TiptapImage.extend({
		addAttributes() {
			return {
				path: {
					default: null,
					parseHTML: (element) => element.getAttribute('src'),
					renderHTML: (attributes) => (attributes.path ? { src: attributes.path } : {})
				}
			};
		}
	});

	// Inline math preserved for old content (validator: exactly {latex}).
	// No toolbar button creates these; they round-trip untouched.
	const BodyMath = Node.create({
		name: 'math',
		group: 'inline',
		inline: true,
		atom: true,
		selectable: true,
		addAttributes() {
			return {
				latex: {
					default: '',
					parseHTML: (element) => element.getAttribute('data-latex') ?? ''
				}
			};
		},
		parseHTML() {
			return [{ tag: 'span[data-math]' }];
		},
		renderHTML({ HTMLAttributes }) {
			return [
				'span',
				{
					'data-math': '',
					'data-latex': String(HTMLAttributes.latex ?? '')
				}
			];
		}
	});
	// Link stores only href (validator 0032: exactly one `href` key).
	const StrictLink = Link.extend({
		addAttributes() {
			return {
				href: {
					default: null,
					parseHTML: (element) => element.getAttribute('href'),
					renderHTML: (attributes) => (attributes.href ? { href: attributes.href } : {})
				}
			};
		}
	});

	let {
		content = $bindable<Json | null>(null),
		editor = $bindable<Editor | null>(null),
		placeholder = ''
	}: {
		content: Json | null;
		editor: Editor | null;
		placeholder?: string;
	} = $props();

	let host = $state<HTMLDivElement | null>(null);
	let instance: Editor | null = null;

	function initialDoc(): Content | undefined {
		if (content && typeof content === 'object' && 'type' in content && content.type === 'doc') {
			// Same JSON shape; Content is the narrower editor-side view.
			return content as unknown as Content;
		}
		return undefined;
	}

	onMount(() => {
		if (!host) return;
		const next = new Editor({
			extensions: [
				StarterKit.configure({
					codeBlock: false,
					hardBreak: false,
					horizontalRule: false,
					link: false
				}),
				BodyImage,
				BodyMath,
				StrictLink.configure({ openOnClick: false, autolink: false }),
				Placeholder.configure({ placeholder })
			],
			content: initialDoc(),
			editorProps: {
				attributes: {
					class: 'rich-editor-body',
					'aria-label': placeholder || 'Isi tulisan'
				}
			},
			onUpdate: ({ editor: updated }) => {
				content = updated.getJSON() as unknown as Json;
			}
		});
		next.mount(host);
		instance = next;
		editor = next;
		return () => {
			next.unmount();
			next.destroy();
			instance = null;
			editor = null;
		};
	});

	// External writes (draft loaded async, image inserted via toolbar command)
	// flow into the editor; equality guard stops update loops. JSON clone on
	// purpose: structuredClone chokes once Svelte proxies touch the doc.
	$effect(() => {
		const current = instance;
		const doc = content;
		if (!current || !doc) return;
		const incoming = JSON.parse(JSON.stringify(doc)) as unknown;
		const same = JSON.stringify(current.getJSON()) === JSON.stringify(incoming);
		if (!same) current.commands.setContent(incoming as Content);
	});
</script>

<div class="rich-editor-wrap">
	<div bind:this={host} class="w-full"></div>
</div>

<style>
	.rich-editor-wrap :global(.rich-editor-body) {
		min-height: 12rem;
		border-radius: 0.75rem;
		border: 1px solid var(--border);
		background: #fff;
		padding: 0.75rem 1rem;
		font-size: 14px;
		line-height: 1.7;
		color: #1e293b;
		outline: none;
		transition:
			border-color 0.15s,
			box-shadow 0.15s;
	}
	.rich-editor-wrap :global(.rich-editor-body:focus-within),
	.rich-editor-wrap :global(.rich-editor-body.ProseMirror-focused) {
		border-color: #0284c7;
		box-shadow: 0 0 0 2px rgba(2, 132, 199, 0.15);
	}
	.rich-editor-wrap :global(.rich-editor-body h1) {
		font-weight: 800;
		font-size: 1.6em;
		line-height: 1.3;
		margin: 0.4em 0;
	}
	.rich-editor-wrap :global(.rich-editor-body h2) {
		font-weight: 800;
		font-size: 1.4em;
		line-height: 1.3;
		margin: 0.4em 0;
	}
	.rich-editor-wrap :global(.rich-editor-body h3) {
		font-weight: 700;
		font-size: 1.2em;
		margin: 0.4em 0;
	}
	.rich-editor-wrap :global(.rich-editor-body h4) {
		font-weight: 700;
		font-size: 1.05em;
		margin: 0.3em 0;
	}
	.rich-editor-wrap :global(.rich-editor-body h5) {
		font-weight: 700;
		font-size: 1em;
		margin: 0.3em 0;
	}
	.rich-editor-wrap :global(.rich-editor-body h6) {
		font-weight: 700;
		font-size: 0.9em;
		color: #475569;
		margin: 0.3em 0;
	}
	.rich-editor-wrap :global(.rich-editor-body p) {
		margin: 0.4em 0;
	}
	.rich-editor-wrap :global(.rich-editor-body ul),
	.rich-editor-wrap :global(.rich-editor-body ol) {
		padding-left: 1.4em;
		margin: 0.4em 0;
	}
	.rich-editor-wrap :global(.rich-editor-body ul) {
		list-style: disc;
	}
	.rich-editor-wrap :global(.rich-editor-body ol) {
		list-style: decimal;
	}
	.rich-editor-wrap :global(.rich-editor-body blockquote) {
		border-left: 3px solid #cbd5e1;
		padding-left: 10px;
		color: #475569;
		margin: 0.6em 0;
	}
	.rich-editor-wrap :global(.rich-editor-body a) {
		color: #0284c7;
		text-decoration: underline;
	}
	.rich-editor-wrap :global(.rich-editor-body code) {
		font-family: ui-monospace, monospace;
		font-size: 0.85em;
		background: rgba(15, 23, 42, 0.06);
		border-radius: 4px;
		padding: 0 4px;
	}
	.rich-editor-wrap :global(.rich-editor-body img) {
		max-width: 100%;
		border-radius: 8px;
		margin: 0.5em 0;
	}
	.rich-editor-wrap :global(.rich-editor-body .body-math) {
		font-family: ui-monospace, monospace;
		background: rgba(2, 132, 199, 0.1);
		border-radius: 4px;
		padding: 0 6px;
	}
	.rich-editor-wrap :global(.rich-editor-body p.is-editor-empty:first-child::before) {
		content: attr(data-placeholder);
		color: #94a3b8;
		float: left;
		height: 0;
		pointer-events: none;
	}
</style>
