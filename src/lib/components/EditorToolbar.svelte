<script lang="ts">
	import {
		Heading1,
		Heading2,
		Heading3,
		Heading4,
		Heading5,
		Heading6,
		Bold,
		Italic,
		Underline,
		Strikethrough,
		CodeXml,
		Quote,
		List,
		ListOrdered,
		Link2,
		Upload,
		Sigma
	} from '@lucide/svelte';
	import MathPalette from './MathPalette.svelte';

	let {
		onInsert,
		onUpload
	}: {
		onInsert: (snippet: string, cursorBack?: number) => void;
		onUpload: () => void;
	} = $props();

	const btn =
		'rounded-lg p-1.5 text-slate-500 transition hover:bg-white hover:text-slate-800 hover:shadow-sm focus:outline-none';
	const textBtn =
		'min-w-8 rounded-lg px-2 py-1.5 text-sm text-slate-500 transition hover:bg-white hover:text-slate-800 hover:shadow-sm focus:outline-none';
	const divider = 'mx-1 h-5 w-px shrink-0 bg-slate-200';
</script>

<div
	class="flex flex-wrap items-center gap-0.5 rounded-xl bg-slate-50 p-1.5"
	role="toolbar"
	aria-label="Format tulisan"
>
	<div class="flex items-center" role="group" aria-label="Judul">
		<button
			type="button"
			onclick={() => onInsert('\n\n# ', 0)}
			title="Judul 1"
			aria-label="Judul 1"
			class="{textBtn} font-bold">H1</button
		>
		<button
			type="button"
			onclick={() => onInsert('\n\n## ', 0)}
			title="Judul 2"
			aria-label="Judul 2"
			class="{textBtn} font-bold">H2</button
		>
		<button
			type="button"
			onclick={() => onInsert('\n\n### ', 0)}
			title="Judul 3"
			aria-label="Judul 3"
			class="{textBtn} font-bold">H3</button
		>
		<button
			type="button"
			onclick={() => onInsert('\n\n#### ', 0)}
			title="Judul 4"
			aria-label="Judul 4"
			class="{textBtn} font-bold">H4</button
		>
		<button
			type="button"
			onclick={() => onInsert('\n\n##### ', 0)}
			title="Judul 5"
			aria-label="Judul 5"
			class="{textBtn} font-bold">H5</button
		>
		<button
			type="button"
			onclick={() => onInsert('\n\n###### ', 0)}
			title="Judul 6"
			aria-label="Judul 6"
			class="{textBtn} font-bold">H6</button
		>
	</div>
	<span class={divider} aria-hidden="true"></span>
	<div class="flex items-center" role="group" aria-label="Penekanan">
		<button
			type="button"
			onclick={() => onInsert('**teks**', 2)}
			title="Tebal"
			aria-label="Tebal"
			class="{textBtn} font-bold">B</button
		>
		<button
			type="button"
			onclick={() => onInsert('*teks*', 1)}
			title="Miring"
			aria-label="Miring"
			class="{textBtn} font-bold italic">I</button
		>
		<button
			type="button"
			onclick={() => onInsert('__teks__', 2)}
			title="Garis bawah"
			aria-label="Garis bawah"
			class="{textBtn} font-bold underline">U</button
		>
		<button
			type="button"
			onclick={() => onInsert('~~teks~~', 2)}
			title="Coret"
			aria-label="Coret"
			class="{textBtn} font-bold line-through">S</button
		>
		<button
			type="button"
			onclick={() => onInsert('`teks`', 1)}
			title="Kode"
			aria-label="Kode"
			class="{textBtn} font-mono text-xs">&lt;/&gt;</button
		>
	</div>
	<span class={divider} aria-hidden="true"></span>
	<div class="flex items-center" role="group" aria-label="Struktur dan media">
		<button
			type="button"
			onclick={() => onInsert('\n\n> ', 0)}
			title="Kutipan"
			aria-label="Kutipan"
			class={btn}
		>
			<Quote size={16} aria-hidden="true" />
		</button>
		<button
			type="button"
			onclick={() => onInsert('\n\n- ', 0)}
			title="Daftar poin"
			aria-label="Daftar poin"
			class={btn}
		>
			<List size={16} aria-hidden="true" />
		</button>
		<button
			type="button"
			onclick={() => onInsert('\n\n1. ', 0)}
			title="Daftar bernomor"
			aria-label="Daftar bernomor"
			class={btn}
		>
			<ListOrdered size={16} aria-hidden="true" />
		</button>
		<button
			type="button"
			onclick={() => onInsert('[teks](https://)', 1)}
			title="Tautan"
			aria-label="Tautan"
			class={btn}
		>
			<Link2 size={16} aria-hidden="true" />
		</button>
		<button
			type="button"
			onclick={onUpload}
			title="Sisipkan gambar"
			aria-label="Sisipkan gambar"
			class={btn}
		>
			<Upload size={16} aria-hidden="true" />
		</button>
	</div>
	<span class={divider} aria-hidden="true"></span>
	<div class="flex items-center" role="group" aria-label="Rumus">
		<button
			type="button"
			onclick={() => onInsert('$$', 1)}
			title="Rumus sebaris"
			aria-label="Rumus sebaris"
			class={btn}
		>
			<Sigma size={16} aria-hidden="true" />
		</button>
		<button
			type="button"
			onclick={() => onInsert('\n\n$$$$\n\n', 4)}
			title="Rumus blok"
			aria-label="Rumus blok"
			class="{textBtn} font-mono font-bold">$$</button
		>
		<MathPalette onPick={onInsert} />
	</div>
</div>
