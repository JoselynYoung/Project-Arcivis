<script lang="ts">
	import { Omega, X } from '@lucide/svelte';

	let { onPick }: { onPick: (snippet: string, cursorBack?: number) => void } = $props();

	let open = $state(false);

	const btn =
		'rounded-lg p-1.5 text-slate-500 transition hover:bg-white hover:text-slate-800 hover:shadow-sm focus:outline-none';

	// Label shown on the key, LaTeX inserted at the cursor, caret steps back.
	const symbols: { label: string; latex: string; back?: number }[] = [
		{ label: 'π', latex: '\\pi' },
		{ label: '√', latex: '\\sqrt{}', back: 1 },
		{ label: 'α', latex: '\\alpha' },
		{ label: 'β', latex: '\\beta' },
		{ label: 'γ', latex: '\\gamma' },
		{ label: 'Δ', latex: '\\Delta' },
		{ label: 'θ', latex: '\\theta' },
		{ label: 'λ', latex: '\\lambda' },
		{ label: 'μ', latex: '\\mu' },
		{ label: 'σ', latex: '\\sigma' },
		{ label: 'φ', latex: '\\phi' },
		{ label: '∞', latex: '\\infty' },
		{ label: '±', latex: '\\pm' },
		{ label: '×', latex: '\\times' },
		{ label: '÷', latex: '\\div' },
		{ label: '≈', latex: '\\approx' },
		{ label: '≠', latex: '\\neq' },
		{ label: '≤', latex: '\\leq' },
		{ label: '≥', latex: '\\geq' },
		{ label: '→', latex: '\\rightarrow' }
	];

	const templates: { label: string; snippet: string; back: number }[] = [
		{ label: 'Pecahan', snippet: '\\frac{}{}', back: 3 },
		{ label: 'Pangkat', snippet: '^{}', back: 1 },
		{ label: 'Indeks bawah', snippet: '_{}', back: 1 },
		{ label: 'Akar', snippet: '\\sqrt{}', back: 1 },
		{ label: 'Sigma batas', snippet: '\\sum_{}^{}', back: 3 },
		{ label: 'Integral batas', snippet: '\\int_{}^{}', back: 3 }
	];
</script>

<div class="relative">
	<button
		type="button"
		onclick={() => (open = !open)}
		aria-expanded={open}
		title="Simbol dan persamaan"
		aria-label="Simbol dan persamaan"
		class={btn}
	>
		<Omega size={16} aria-hidden="true" />
	</button>
	{#if open}
		<div
			role="dialog"
			aria-label="Sisipkan simbol atau persamaan"
			class="absolute top-full left-0 z-30 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl"
		>
			<div class="mb-2 flex items-center justify-between">
				<p class="text-xs font-semibold text-slate-700">Simbol</p>
				<button
					type="button"
					aria-label="Tutup palet simbol"
					onclick={() => (open = false)}
					class="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
				>
					<X size={14} />
				</button>
			</div>
			<div class="grid grid-cols-5 gap-1">
				{#each symbols as symbol (symbol.latex)}
					<button
						type="button"
						title={symbol.latex}
						onclick={() => onPick(symbol.latex, symbol.back ?? 0)}
						class="rounded-lg px-2 py-1.5 font-mono text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-800"
					>
						{symbol.label}
					</button>
				{/each}
			</div>
			<p class="mt-3 mb-2 text-xs font-semibold text-slate-700">Persamaan</p>
			<div class="flex flex-col gap-1">
				{#each templates as template (template.label)}
					<button
						type="button"
						onclick={() => {
							onPick(template.snippet, template.back);
							open = false;
						}}
						class="rounded-lg px-2 py-1.5 text-left font-mono text-xs text-slate-600 transition hover:bg-slate-100 hover:text-slate-800"
					>
						{template.label}
						<span class="text-slate-400">{template.snippet}</span>
					</button>
				{/each}
			</div>
			<p class="mt-2 text-[11px] leading-4 text-slate-400">
				Simbol tersisip sebagai LaTeX di posisi kursor. Tulis di dalam $...$ atau $$...$$.
			</p>
		</div>
	{/if}
</div>
