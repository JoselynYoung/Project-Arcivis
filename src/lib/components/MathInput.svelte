<script lang="ts">
	import { Sigma } from '@lucide/svelte';

	let {
		value = $bindable(''),
		label,
		placeholder = '',
		multiline = false,
		rows = 2,
		maxlength,
		required = false,
		ariaLabel
	}: {
		value: string;
		label: string;
		placeholder?: string;
		multiline?: boolean;
		rows?: number;
		maxlength?: number;
		required?: boolean;
		ariaLabel?: string;
	} = $props();

	let field = $state<HTMLInputElement | HTMLTextAreaElement | null>(null);

	// Wraps the current selection in $…$ so InlineMath renders it as KaTeX.
	function insertMath() {
		const el = field;
		if (!el) return;
		const start = el.selectionStart ?? value.length;
		const end = el.selectionEnd ?? value.length;
		const snippet = '$' + value.slice(start, end) + '$';
		value = value.slice(0, start) + snippet + value.slice(end);
		const caret = start + snippet.length - 1;
		requestAnimationFrame(() => {
			el.focus();
			el.setSelectionRange(caret, caret);
		});
	}

	const inputClass =
		'w-full rounded-xl border border-primary-100 bg-white px-4 text-sm text-slate-800 transition outline-none placeholder:text-slate-400 focus:border-primary-600 focus:ring-2 focus:ring-primary-100';
</script>

<label class="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
	<span class="flex items-center justify-between">
		{label}
		<button
			type="button"
			onclick={insertMath}
			title="Sisipkan rumus ($…$)"
			aria-label="Sisipkan rumus"
			class="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
		>
			<Sigma size={14} aria-hidden="true" />
		</button>
	</span>
	{#if multiline}
		<textarea
			bind:this={field}
			bind:value
			{rows}
			{maxlength}
			{required}
			{placeholder}
			aria-label={ariaLabel ?? label}
			class="{inputClass} resize-y py-3 leading-6"></textarea>
	{:else}
		<input
			bind:this={field}
			bind:value
			type="text"
			{maxlength}
			{required}
			{placeholder}
			aria-label={ariaLabel ?? label}
			class="{inputClass} h-11"
		/>
	{/if}
</label>
