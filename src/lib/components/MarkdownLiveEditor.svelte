<script lang="ts">
	import { untrack } from 'svelte';
	import { EditorState } from '@codemirror/state';
	import {
		Decoration,
		EditorView,
		ViewPlugin,
		WidgetType,
		keymap,
		type ViewUpdate,
		type DecorationSet
	} from '@codemirror/view';
	import { minimalSetup } from 'codemirror';
	import { markdown } from '@codemirror/lang-markdown';
	import { Strikethrough } from '@lezer/markdown';
	import { syntaxTree } from '@codemirror/language';

	export interface LiveEditorApi {
		insertAtCursor: (snippet: string, cursorBack?: number) => void;
		focus: () => void;
	}

	let {
		value = $bindable(''),
		api = $bindable<LiveEditorApi | null>(null),
		placeholder = ''
	}: {
		value: string;
		api: LiveEditorApi | null;
		placeholder?: string;
	} = $props();

	let host = $state<HTMLDivElement | null>(null);
	// Plain instance on purpose: storing the EditorView in $state makes the
	// setup effect read and write the same state (mount/destroy loop).
	let view: EditorView | null = null;

	const hideMark = Decoration.replace({});
	const boldMark = Decoration.mark({ class: 'cm-live-bold' });
	const italicMark = Decoration.mark({ class: 'cm-live-italic' });
	const underlineMark = Decoration.mark({ class: 'cm-live-underline' });
	const strikeMark = Decoration.mark({ class: 'cm-live-strike' });
	const linkMark = Decoration.mark({ class: 'cm-live-link' });
	const quoteMark = Decoration.mark({ class: 'cm-live-quote' });
	const codeMark = Decoration.mark({ class: 'cm-live-code' });

	class BulletWidget extends WidgetType {
		toDOM() {
			const span = document.createElement('span');
			span.textContent = '• ';
			span.className = 'cm-live-bullet';
			return span;
		}
	}

	function headingClass(level: number): string {
		return `cm-live-h${Math.min(Math.max(level, 1), 6)}`;
	}

	// Obsidian-style live preview: delimiter runs (`**`, `#`, backticks, `- `)
	// collapse in place while their content renders styled. The stored text
	// stays raw markdown — only the display executes.
	const liveMarks = ViewPlugin.fromClass(
		class {
			decorations: DecorationSet;
			constructor(view: EditorView) {
				this.decorations = buildDecorations(view);
			}
			update(update: ViewUpdate) {
				if (update.docChanged || update.viewportChanged) {
					this.decorations = buildDecorations(update.view);
				}
			}
		},
		{ decorations: (plugin) => plugin.decorations }
	);

	function buildDecorations(view: EditorView): DecorationSet {
		const widgets: { from: number; to: number; value: Decoration }[] = [];
		const tree = syntaxTree(view.state);
		tree.iterate({
			from: 0,
			to: view.state.doc.length,
			enter(node) {
				const name = node.type.name;
				const get = (from: number, to: number) => view.state.doc.sliceString(from, to);
				if (name === 'StrongEmphasis' || name === 'Emphasis') {
					const marks: { from: number; to: number }[] = [];
					let child = node.node.firstChild;
					while (child) {
						if (child.type.name === 'EmphasisMark') marks.push({ from: child.from, to: child.to });
						child = child.nextSibling;
					}
					if (marks.length >= 2) {
						const open = get(marks[0].from, marks[0].to);
						const underline = open.includes('__');
						for (const mark of marks)
							widgets.push({ from: mark.from, to: mark.to, value: hideMark });
						const innerFrom = marks[0].to;
						const innerTo = marks[marks.length - 1].from;
						if (innerTo > innerFrom) {
							widgets.push({
								from: innerFrom,
								to: innerTo,
								value:
									name === 'StrongEmphasis' && !underline
										? boldMark
										: underline
											? underlineMark
											: italicMark
							});
						}
						return false;
					}
				}
				if (name === 'Strikethrough') {
					let child = node.node.firstChild;
					while (child) {
						if (child.type.name === 'StrikethroughMark') {
							widgets.push({ from: child.from, to: child.to, value: hideMark });
						}
						child = child.nextSibling;
					}
					widgets.push({ from: node.from, to: node.to, value: strikeMark });
					return false;
				}
				if (name === 'InlineCode') {
					let child = node.node.firstChild;
					while (child) {
						if (child.type.name === 'CodeMark') {
							widgets.push({ from: child.from, to: child.to, value: hideMark });
						}
						child = child.nextSibling;
					}
					widgets.push({ from: node.from, to: node.to, value: codeMark });
					return false;
				}
				if (name.startsWith('ATXHeading')) {
					const level = Number(name.replace('ATXHeading', '')) || 1;
					let child = node.node.firstChild;
					while (child) {
						if (child.type.name === 'HeaderMark') {
							widgets.push({ from: child.from, to: child.to, value: hideMark });
						}
						child = child.nextSibling;
					}
					widgets.push({
						from: node.from,
						to: node.to,
						value: Decoration.mark({ class: headingClass(level) })
					});
					return false;
				}
				if (name === 'ListMark') {
					const line = view.state.doc.lineAt(node.from).text;
					if (/^\s*[-*•]\s/.test(line)) {
						widgets.push({
							from: node.from,
							to: node.to,
							value: Decoration.replace({ widget: new BulletWidget() })
						});
					}
					return false;
				}
				if (name === 'Link') {
					const kids: { name: string; from: number; to: number }[] = [];
					let child = node.node.firstChild;
					while (child) {
						kids.push({ name: child.type.name, from: child.from, to: child.to });
						child = child.nextSibling;
					}
					for (const kid of kids) {
						if (kid.name === 'LinkMark' || kid.name === 'URL') {
							widgets.push({ from: kid.from, to: kid.to, value: hideMark });
						}
					}
					const text = kids.find((kid) => kid.name !== 'LinkMark' && kid.name !== 'URL');
					if (text && text.to > text.from) {
						widgets.push({ from: text.from, to: text.to, value: linkMark });
					}
					return false;
				}
				if (name === 'Blockquote') {
					let child = node.node.firstChild;
					while (child) {
						if (child.type.name === 'QuoteMark') {
							widgets.push({ from: child.from, to: child.to, value: hideMark });
						}
						child = child.nextSibling;
					}
					widgets.push({ from: node.from, to: node.to, value: quoteMark });
					return false;
				}
				return undefined;
			}
		});
		widgets.sort((a, b) => a.from - b.from || a.to - b.to);
		return Decoration.set(widgets.map((widget) => widget.value.range(widget.from, widget.to)));
	}

	const liveTheme = EditorView.theme({
		'&': { backgroundColor: 'transparent' },
		'.cm-content': {
			fontFamily: 'inherit',
			fontSize: '14px',
			lineHeight: '1.7',
			color: '#1e293b',
			padding: '0'
		},
		'.cm-line': { padding: '0' },
		'.cm-live-bold': { fontWeight: '700' },
		'.cm-live-italic': { fontStyle: 'italic' },
		'.cm-live-underline': { textDecoration: 'underline' },
		'.cm-live-strike': { textDecoration: 'line-through' },
		'.cm-live-code': {
			fontFamily: 'ui-monospace, monospace',
			fontSize: '0.85em',
			backgroundColor: 'rgba(15, 23, 42, 0.06)',
			borderRadius: '4px',
			padding: '0 4px'
		},
		'.cm-live-bullet': { color: '#0284c7' },
		'.cm-live-link': { color: '#0284c7', textDecoration: 'underline' },
		'.cm-live-quote': { color: '#475569', borderLeft: '3px solid #cbd5e1', paddingLeft: '10px' },
		'.cm-live-h1': { fontWeight: '800', fontSize: '1.6em', lineHeight: '1.3' },
		'.cm-live-h2': { fontWeight: '800', fontSize: '1.4em', lineHeight: '1.3' },
		'.cm-live-h3': { fontWeight: '700', fontSize: '1.2em', lineHeight: '1.4' },
		'.cm-live-h4': { fontWeight: '700', fontSize: '1.05em' },
		'.cm-live-h5': { fontWeight: '700', fontSize: '1em' },
		'.cm-live-h6': { fontWeight: '700', fontSize: '0.9em', color: '#475569' }
	});

	$effect(() => {
		if (!host || view) return;
		const startDoc = untrack(() => value);
		const next = new EditorView({
			parent: host,
			state: EditorState.create({
				doc: startDoc,
				extensions: [
					minimalSetup,
					keymap.of([]),
					markdown({ extensions: Strikethrough }),
					liveMarks,
					liveTheme,
					EditorView.lineWrapping,
					EditorView.updateListener.of((update) => {
						if (update.docChanged) {
							const text = update.state.doc.toString();
							if (text !== value) value = text;
						}
					}),
					EditorView.contentAttributes.of({ 'aria-label': placeholder || 'Isi tulisan' })
				]
			})
		});
		view = next;
		api = {
			insertAtCursor(snippet: string, cursorBack = 0) {
				const current = view;
				if (!current) return;
				const range = current.state.selection.main;
				current.dispatch({
					changes: { from: range.from, to: range.to, insert: snippet },
					selection: {
						anchor: range.from + snippet.length - cursorBack,
						head: range.from + snippet.length - cursorBack
					}
				});
				current.focus();
			},
			focus() {
				view?.focus();
			}
		};
		return () => {
			view?.destroy();
			view = null;
			api = null;
		};
	});

	// External writes (draft loaded async, image inserted) flow into the editor.
	$effect(() => {
		const current = view;
		if (!current) return;
		const text = value;
		if (current.state.doc.toString() !== text) {
			current.dispatch({
				changes: { from: 0, to: current.state.doc.length, insert: text }
			});
		}
	});
</script>

<div
	bind:this={host}
	class="w-full rounded-xl border border-primary-100 bg-white px-4 py-3 text-[14px] leading-7 text-slate-800 transition outline-none focus-within:border-primary-600 focus-within:ring-2 focus-within:ring-primary-100"
></div>

<style>
	/* CodeMirror internals keep their own layout; only the caret color follows the app. */
	div :global(.cm-cursor) {
		border-left-color: #0284c7;
	}
</style>
