<script lang="ts">
	import { ArrowLeft, ChevronDown } from '@lucide/svelte';
	import EditorToolbar from '#lib/components/EditorToolbar.svelte';
	import RichTextEditor from '#lib/components/RichTextEditor.svelte';
	import MathInput from '#lib/components/MathInput.svelte';
	import type { Editor } from '@tiptap/core';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import AuthNotice from '#lib/components/AuthNotice.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import { getPublicSubjects } from '#lib/services/subjects';
	import { submitBankQuestion } from '#lib/services/bank';
	import { isEmptyDoc, normalizeDoc } from '#lib/services/tiptapDoc';
	import type { Json } from '#lib/types/database.types';
	import { getMyRole, CONTRIBUTOR_ROLES } from '#lib/services/profile';
	import { supabase } from '#lib/services/supabaseClient';

	let signedIn = $state<boolean | null>(null);
	let role = $state<string | null>(null);
	const canContribute = $derived(role !== null && CONTRIBUTOR_ROLES.includes(role));

	let subjects = $state<{ id: string; name: string }[]>([]);
	let subjectId = $state<string | null>(null);
	let topic = $state('');
	let difficulty = $state('Sedang');
	let text = $state('');
	let stimulusDoc = $state<Json | null>(null);
	let stimulusEditor = $state<Editor | null>(null);
	let options = $state(['', '', '', '', '']);
	let correctIndex = $state(0);
	let explanation = $state('');
	let optionExplanations = $state(['', '', '', '', '']);
	let sending = $state(false);
	let formError = $state<string | null>(null);
	let sent = $state(false);

	$effect(() => {
		supabase.auth.getSession().then(async ({ data }) => {
			signedIn = !!data.session;
			if (data.session) {
				role = await getMyRole();
			}
		});
		getPublicSubjects().then(({ data, error }) => {
			if (!error) subjects = data;
		});
	});

	const optionLetters = ['A', 'B', 'C', 'D', 'E'];

	async function submit(event: Event) {
		event.preventDefault();
		if (sending) return;
		sending = true;
		formError = null;

		const entries = options
			.map((option, index) => ({ text: option.trim(), index }))
			.filter((entry) => entry.text.length > 0);
		if (entries.length < 2) {
			sending = false;
			formError = 'Minimal dua pilihan jawaban.';
			return;
		}
		const keyPosition = entries.findIndex((entry) => entry.index === correctIndex);
		if (keyPosition < 0) {
			sending = false;
			formError = 'Pilihan yang ditandai benar masih kosong.';
			return;
		}

		const stimulus = stimulusEditor
			? normalizeDoc(stimulusEditor.getJSON())
			: stimulusDoc
				? normalizeDoc(stimulusDoc)
				: null;
		const { error } = await submitBankQuestion({
			subjectId,
			topic,
			difficulty,
			text,
			stimulus: stimulus && !isEmptyDoc(stimulus) ? stimulus : null,
			options: entries.map((entry) => entry.text),
			correctIndex: keyPosition,
			explanation,
			optionExplanations: entries.map((entry) => optionExplanations[entry.index] ?? '')
		});

		sending = false;
		if (error) {
			formError = error;
			return;
		}
		sent = true;
		subjectId = null;
		topic = '';
		difficulty = 'Sedang';
		text = '';
		stimulusDoc = null;
		options = ['', '', '', '', ''];
		correctIndex = 0;
		explanation = '';
		optionExplanations = ['', '', '', '', ''];
		goto(resolve('/contribute'));
	}
</script>

<svelte:head>
	<title>Buat Soal · Arcivis</title>
</svelte:head>

<div class="mx-auto w-full max-w-3xl pb-24">
	{#if signedIn === null}
		<p class="py-8 text-sm text-slate-500">Memuat...</p>
	{:else if !signedIn}
		<div class="py-8">
			<AuthNotice message="Masuk untuk berkontribusi." />
		</div>
	{:else if !canContribute}
		<div class="py-4">
			<a
				href={resolve('/contribute')}
				class="text-sm font-medium text-slate-600 hover:text-slate-800">← Contribute</a
			>
			<h1 class="mt-3 text-2xl font-bold text-slate-900">Buat soal</h1>
		</div>
		<EmptyState
			icon={ArrowLeft}
			title="Khusus Kontributor"
			description="Menulis soal dibuka untuk peran Kontributor ke atas. Hubungi admin untuk upgrade."
		/>
	{:else}
		<div class="py-4">
			<a
				href={resolve('/contribute')}
				class="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-800"
			>
				<ArrowLeft size={14} aria-hidden="true" /> Contribute
			</a>
			<h1 class="mt-8 text-3xl font-semibold tracking-tight text-slate-900">Buat soal</h1>
			<p class="mt-2 text-sm text-slate-500">
				Stimulus, 5 opsi (A–E), kunci, dan pembahasan, ala bank soal. Rumus ditulis
				<code class="rounded bg-slate-100 px-1 font-mono text-xs">$…$</code>.
			</p>
		</div>

		<section aria-label="Tulis soal" class="mb-5 scroll-mt-4">
			{#if sent}
				<p class="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700" role="status">
					Soal terkirim sebagai draft.
				</p>
			{/if}
			<form
				onsubmit={submit}
				class="flex flex-col gap-5 rounded-3xl border border-primary-100 bg-white p-5 shadow-sm sm:p-8"
			>
				{#if formError}
					<p class="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700" role="alert">
						{formError}
					</p>
				{/if}
				<div class="grid grid-cols-2 gap-4">
					<label class="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
						Mapel
						<span class="relative block">
							<select
								bind:value={subjectId}
								class="h-11 w-full cursor-pointer appearance-none rounded-xl border border-primary-100 bg-white pr-10 pl-4 text-sm text-slate-800 transition outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
							>
								<option value={null}>Umum</option>
								{#each subjects as subject (subject.id)}
									<option value={subject.id}>{subject.name}</option>
								{/each}
							</select>
							<ChevronDown
								size={16}
								aria-hidden="true"
								class="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-slate-500"
							/>
						</span>
					</label>
					<label class="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
						Tingkat
						<span class="relative block">
							<select
								bind:value={difficulty}
								class="h-11 w-full cursor-pointer appearance-none rounded-xl border border-primary-100 bg-white pr-10 pl-4 text-sm text-slate-800 transition outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
							>
								<option>Mudah</option>
								<option>Sedang</option>
								<option>Sulit</option>
							</select>
							<ChevronDown
								size={16}
								aria-hidden="true"
								class="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-slate-500"
							/>
						</span>
					</label>
				</div>
				<label class="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
					Topik / Bab (opsional)
					<input
						type="text"
						bind:value={topic}
						maxlength={80}
						placeholder="mis. Persamaan kuadrat"
						class="h-11 w-full rounded-xl border border-primary-100 bg-white px-4 text-sm text-slate-800 transition outline-none placeholder:text-slate-500 focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
					/>
				</label>
				<div class="flex flex-col gap-1.5">
					<span class="text-sm font-medium text-slate-700"
						>Stimulus / bacaan (opsional, dukung rumus)</span
					>
					<EditorToolbar editor={stimulusEditor} showMath />
					<RichTextEditor
						bind:content={stimulusDoc}
						bind:editor={stimulusEditor}
						placeholder="Tempel bacaan, tabel soal, atau konteks..."
					/>
				</div>
				<MathInput
					bind:value={text}
					label="Teks soal"
					multiline
					rows={3}
					placeholder="Tulis pertanyaan di sini, rumus dengan $…$..."
				/>
				<fieldset class="flex flex-col gap-3">
					<legend class="text-sm font-medium text-slate-700">
						Pilihan jawaban (centang yang benar)
					</legend>
					{#each [0, 1, 2, 3, 4] as i (i)}
						<div class="flex items-start gap-2">
							<input
								type="radio"
								name="correct"
								checked={correctIndex === i}
								onchange={() => (correctIndex = i)}
								aria-label="Tandai pilihan {optionLetters[i]} sebagai jawaban benar"
								class="mt-3.5 h-4 w-4 shrink-0 accent-primary-600"
							/>
							<div class="flex-1">
								<MathInput
									bind:value={options[i]}
									label="Pilihan {optionLetters[i]}"
									placeholder="Pilihan {optionLetters[i]} (rumus dengan $…$)"
								/>
							</div>
						</div>
						<details class="ml-6 text-xs">
							<summary class="cursor-pointer text-slate-500 transition hover:text-slate-700">
								Kenapa {optionLetters[i]}
								{i === correctIndex ? 'benar' : 'salah'}? (opsional)
							</summary>
							<MathInput
								bind:value={optionExplanations[i]}
								label="Alasan {optionLetters[i]}"
								placeholder="Jelaskan pengecoh ini..."
							/>
						</details>
					{/each}
				</fieldset>
				<MathInput
					bind:value={explanation}
					label="Pembahasan (opsional)"
					multiline
					rows={3}
					placeholder="Pembahasan lengkap..."
				/>
				<button
					type="submit"
					disabled={sending}
					class="h-11 w-full rounded-xl bg-primary-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 disabled:bg-slate-200 disabled:text-slate-400"
				>
					{sending ? 'Mengirim...' : 'Kirim soal'}
				</button>
			</form>
		</section>
	{/if}
</div>
