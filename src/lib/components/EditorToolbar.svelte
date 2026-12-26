<script lang="ts">
	import type { Editor } from '@tiptap/core';
	import { Quote, List, ListOrdered, Link2, Upload, Sigma } from '@lucide/svelte';
	import { isSafeHref } from '#lib/services/contributions';

	let {
		editor,
		onUpload,
		showMath = false
	}: {
		editor: Editor | null;
		onUpload?: () => void;
		showMath?: boolean;
	} = $props();

	const btn =
		'rounded-lg p-1.5 text-slate-500 transition hover:bg-white hover:text-slate-800 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 disabled:opacity-40';
	const textBtn =
		'min-w-8 rounded-lg px-2 py-1.5 text-sm text-slate-500 transition hover:bg-white hover:text-slate-800 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 disabled:opacity-40';
	const divider = 'mx-1 h-5 w-px shrink-0 bg-slate-200';

	const active = 'bg-white text-slate-900 shadow-sm';

	function toggleHeading(level: 1 | 2 | 3 | 4 | 5 | 6) {
		editor?.chain().focus().toggleHeading({ level }).run();
	}

	function toggleLink() {
		if (!editor) return;
		if (editor.isActive('link')) {
			editor.chain().focus().unsetLink().run();
			return;
		}
		const href = window.prompt('URL tautan (https://…)');
		if (href === null) return;
		const clean = href.trim();
		if (!isSafeHref(clean)) {
			window.alert('Tautan tidak valid. Gunakan http(s):// atau tautan relatif /….');
			return;
		}
		editor.chain().focus().extendMarkRange('link').setLink({ href: clean }).run();
	}

	function insertMath() {
		if (!editor) return;
		const latex = window.prompt('Rumus LaTeX (mis. \\frac{a}{b})');
		if (latex === null) return;
		const clean = latex.trim();
		if (!clean) return;
		editor
			.chain()
			.focus()
			.insertContent({ type: 'math', attrs: { latex: clean } })
			.run();
	}
</script>

<div
	class="flex flex-wrap items-center gap-0.5 rounded-xl bg-slate-50 p-1.5"
	role="toolbar"
	aria-label="Format tulisan"
>
	<div class="flex items-center" role="group" aria-label="Judul">
		{#each [1, 2, 3, 4, 5, 6] as level (level)}
			<button
				type="button"
				onclick={() => toggleHeading(level as 1 | 2 | 3 | 4 | 5 | 6)}
				disabled={!editor}
				title="Judul {level}"
				aria-label="Judul {level}"
				aria-pressed={editor?.isActive('heading', { level }) ?? false}
				class="{textBtn} font-bold {editor?.isActive('heading', { level }) ? active : ''}"
				>H{level}</button
			>
		{/each}
	</div>
	<span class={divider} aria-hidden="true"></span>
	<div class="flex items-center" role="group" aria-label="Penekanan">
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleBold().run()}
			disabled={!editor}
			title="Tebal"
			aria-label="Tebal"
			aria-pressed={editor?.isActive('bold') ?? false}
			class="{textBtn} font-bold {editor?.isActive('bold') ? active : ''}">B</button
		>
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleItalic().run()}
			disabled={!editor}
			title="Miring"
			aria-label="Miring"
			aria-pressed={editor?.isActive('italic') ?? false}
			class="{textBtn} font-bold italic {editor?.isActive('italic') ? active : ''}">I</button
		>
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleUnderline().run()}
			disabled={!editor}
			title="Garis bawah"
			aria-label="Garis bawah"
			aria-pressed={editor?.isActive('underline') ?? false}
			class="{textBtn} font-bold underline {editor?.isActive('underline') ? active : ''}">U</button
		>
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleStrike().run()}
			disabled={!editor}
			title="Coret"
			aria-label="Coret"
			aria-pressed={editor?.isActive('strike') ?? false}
			class="{textBtn} font-bold line-through {editor?.isActive('strike') ? active : ''}">S</button
		>
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleCode().run()}
			disabled={!editor}
			title="Kode"
			aria-label="Kode"
			aria-pressed={editor?.isActive('code') ?? false}
			class="{textBtn} font-mono text-xs {editor?.isActive('code') ? active : ''}">&lt;/&gt;</button
		>
	</div>
	<span class={divider} aria-hidden="true"></span>
	<div class="flex items-center" role="group" aria-label="Struktur dan media">
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleBlockquote().run()}
			disabled={!editor}
			title="Kutipan"
			aria-label="Kutipan"
			aria-pressed={editor?.isActive('blockquote') ?? false}
			class="{btn} {editor?.isActive('blockquote') ? active : ''}"
		>
			<Quote size={16} aria-hidden="true" />
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleBulletList().run()}
			disabled={!editor}
			title="Daftar poin"
			aria-label="Daftar poin"
			aria-pressed={editor?.isActive('bulletList') ?? false}
			class="{btn} {editor?.isActive('bulletList') ? active : ''}"
		>
			<List size={16} aria-hidden="true" />
		</button>
		<button
			type="button"
			onclick={() => editor?.chain().focus().toggleOrderedList().run()}
			disabled={!editor}
			title="Daftar bernomor"
			aria-label="Daftar bernomor"
			aria-pressed={editor?.isActive('orderedList') ?? false}
			class="{btn} {editor?.isActive('orderedList') ? active : ''}"
		>
			<ListOrdered size={16} aria-hidden="true" />
		</button>
		<button
			type="button"
			onclick={toggleLink}
			disabled={!editor}
			title="Tautan"
			aria-label="Tautan"
			aria-pressed={editor?.isActive('link') ?? false}
			class="{btn} {editor?.isActive('link') ? active : ''}"
		>
			<Link2 size={16} aria-hidden="true" />
		</button>
		{#if onUpload}
			<button
				type="button"
				onclick={onUpload}
				disabled={!editor}
				title="Sisipkan gambar"
				aria-label="Sisipkan gambar"
				class={btn}
			>
				<Upload size={16} aria-hidden="true" />
			</button>
		{/if}
		{#if showMath}
			<button
				type="button"
				onclick={insertMath}
				disabled={!editor}
				title="Sisipkan rumus"
				aria-label="Sisipkan rumus"
				class={btn}
			>
				<Sigma size={16} aria-hidden="true" />
			</button>
		{/if}
	</div>
</div>
