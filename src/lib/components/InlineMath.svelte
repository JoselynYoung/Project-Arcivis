<script lang="ts">
	import katex from 'katex';

	let { text }: { text: string } = $props();

	// Splits plain strings on $inline$ and $$block$$ markers; anything else
	// stays escaped text. Used for bank options/explanations, which are
	// stored as strings (not Tiptap docs).
	function segments(input: string): { html: string }[] {
		const parts: { html: string }[] = [];
		const pattern = /\$\$([^$]+?)\$\$|\$([^$\n]+?)\$/g;
		let last = 0;
		let match: RegExpExecArray | null;
		while ((match = pattern.exec(input)) !== null) {
			if (match.index > last) {
				parts.push({ html: escapeHtml(input.slice(last, match.index)) });
			}
			const latex = (match[1] ?? match[2] ?? '').trim();
			const displayMode = match[0].startsWith('$$');
			try {
				parts.push({
					html: katex.renderToString(latex, { displayMode, throwOnError: false })
				});
			} catch {
				parts.push({ html: escapeHtml(match[0]) });
			}
			last = match.index + match[0].length;
		}
		if (last < input.length) {
			parts.push({ html: escapeHtml(input.slice(last)) });
		}
		return parts;
	}

	function escapeHtml(raw: string): string {
		return raw
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;');
	}

	const rendered = $derived(segments(text ?? ''));
</script>

<span class="inline-math">
	{#each rendered as part, i (i)}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html part.html}
	{/each}</span
>
