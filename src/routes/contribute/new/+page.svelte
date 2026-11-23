<script lang="ts">
	import {
		PenLine,
		ArrowLeft,
		ChevronDown,
		Heading1,
		Heading2,
		Heading3,
		Bold,
		Italic,
		Quote,
		List,
		ListOrdered,
		ImagePlus,
		Upload
	} from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import AuthNotice from '#lib/components/AuthNotice.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import { getPublicSubjects } from '#lib/services/subjects';
	import {
		createEmptyDraft,
		finalizeDraft,
		uploadBodyImage,
		uploadCover,
		getPublicTags,
		createTag,
		type ContributionType
	} from '#lib/services/contributions';
	import { submitBankQuestion } from '#lib/services/bank';
	import { getMyRole, CONTRIBUTOR_ROLES } from '#lib/services/profile';
	import { supabase } from '#lib/services/supabaseClient';

	let signedIn = $state<boolean | null>(null);
	let role = $state<string | null>(null);
	const canContribute = $derived(role !== null && CONTRIBUTOR_ROLES.includes(role));

	let subjects = $state<{ id: string; name: string }[]>([]);
	let allTags = $state<{ id: string; name: string }[]>([]);

	let kirimKind = $state<'tulisan' | 'soal'>('tulisan');
	let step = $state<1 | 2>(1);
	let type = $state<ContributionType>('article');
	let title = $state('');
	let subjectId = $state<string | null>(null);
	let description = $state('');
	let tagIds = $state<string[]>([]);
	let newTag = $state('');
	let coverFile = $state<File | null>(null);
	let coverPreview = $state<string | null>(null);
	let draftId = $state<string | null>(null);
	let bodyText = $state('');
	let bodyEl = $state<HTMLTextAreaElement | null>(null);
	let coverInput = $state<HTMLInputElement | null>(null);
	let imageInput = $state<HTMLInputElement | null>(null);
	let sending = $state(false);
	let formError = $state<string | null>(null);
	let sent = $state(false);

	let topic = $state('');
	let difficulty = $state('Sedang');
	let text = $state('');
	let options = $state(['', '', '', '']);
	let correctIndex = $state(0);
	let explanation = $state('');
	let sendingSoal = $state(false);
	let formErrorSoal = $state<string | null>(null);
	let sentSoal = $state(false);

	const AUTOSAVE_KEY = 'kontribusi-draft-backup';

	let presetLoaded = $state(false);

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
		getPublicTags().then(({ data }) => {
			allTags = data;
		});
		try {
			const raw = localStorage.getItem(AUTOSAVE_KEY);
			if (raw) {
				const saved = JSON.parse(raw) as {
					title?: string;
					bodyText?: string;
					description?: string;
				};
				if (typeof saved.title === 'string') title = saved.title;
				if (typeof saved.bodyText === 'string') bodyText = saved.bodyText;
				if (typeof saved.description === 'string') description = saved.description;
			}
		} catch {
			// Corrupt backup ignored.
		}
	});

	$effect(() => {
		try {
			localStorage.setItem(AUTOSAVE_KEY, JSON.stringify({ title, bodyText, description }));
		} catch {
			// Storage full or locked; drafts still submit normally.
		}
	});

	$effect(() => {
		if (presetLoaded) return;
		if (signedIn === null) return;
		presetLoaded = true;
		const kind = page.url.searchParams.get('kind');
		const typeParam = page.url.searchParams.get('type');
		if (kind === 'soal') {
			kirimKind = 'soal';
		} else if (kind === 'tulisan') {
			kirimKind = 'tulisan';
		}
		if (typeParam === 'article' || typeParam === 'learning') {
			type = typeParam;
			if (kind !== 'soal') kirimKind = 'tulisan';
		}
	});

	// Cursor Snippet Insert
	function insertAtCursor(snippet: string, cursorBack = 0) {
		const current = bodyText;
		const el = bodyEl;
		const start = el?.selectionStart ?? current.length;
		const end = el?.selectionEnd ?? current.length;
		bodyText = current.slice(0, start) + snippet + current.slice(end);
		const caret = start + snippet.length - cursorBack;
		requestAnimationFrame(() => {
			el?.focus();
			el?.setSelectionRange(caret, caret);
		});
	}

	// Draft Ensure Helper
	async function ensureDraft(): Promise<string | null> {
		if (draftId) return draftId;
		const { data, error } = await createEmptyDraft(type);
		if (error || !data) {
			formError = error ?? 'Gagal membuat draft.';
			return null;
		}
		draftId = data.id;
		return data.id;
	}

	// Step Two Advance
	async function goStep2() {
		if (!title.trim()) {
			formError = 'Isi judul dulu.';
			return;
		}
		formError = null;
		step = 2;
		await ensureDraft();
	}

	// Cover Picker Handler
	function onCoverPicked(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0] ?? null;
		if (!file) return;
		if (!file.type.startsWith('image/')) {
			formError = 'File sampul harus berupa gambar.';
			return;
		}
		if (file.size > 2 * 1024 * 1024) {
			formError = 'Ukuran sampul maksimal 2MB.';
			return;
		}
		formError = null;
		coverFile = file;
		if (coverPreview) URL.revokeObjectURL(coverPreview);
		coverPreview = URL.createObjectURL(file);
	}

	// Body Image Upload Handler
	async function onBodyImagePicked(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0] ?? null;
		input.value = '';
		if (!file) return;
		const id = await ensureDraft();
		if (!id) return;
		const { data: path, error } = await uploadBodyImage(file, id);
		if (error || !path) {
			formError = error ?? 'Gagal mengunggah gambar.';
			return;
		}
		insertAtCursor(`\n\n![gambar](${path})\n\n`);
	}

	// Tag Toggle Handler
	async function toggleTag(tagId: string) {
		tagIds = tagIds.includes(tagId) ? tagIds.filter((id) => id !== tagId) : [...tagIds, tagId];
	}

	// Tag Create Handler
	async function addTag() {
		const name = newTag.trim();
		if (!name) return;
		const existing = allTags.find((tag) => tag.name.toLowerCase() === name.toLowerCase());
		if (existing) {
			if (!tagIds.includes(existing.id)) tagIds = [...tagIds, existing.id];
			newTag = '';
			return;
		}
		const { data, error } = await createTag(name);
		if (error || !data) {
			formError = error ?? 'Gagal membuat tag.';
			return;
		}
		allTags = [...allTags, { id: data.id, name }];
		tagIds = [...tagIds, data.id];
		newTag = '';
	}

	// Draft Publish Handler
	async function publish(event: Event) {
		event.preventDefault();
		if (sending) return;
		sending = true;
		formError = null;

		const id = await ensureDraft();
		if (!id) {
			sending = false;
			return;
		}

		const {
			data: { user }
		} = await supabase.auth.getUser();
		if (!user) {
			sending = false;
			formError = 'Masuk untuk menerbitkan.';
			return;
		}

		let coverUrl: string | null = null;
		if (coverFile) {
			const uploaded = await uploadCover(coverFile, user.id);
			if (uploaded.error || !uploaded.data) {
				sending = false;
				formError = uploaded.error ?? 'Gagal mengunggah sampul.';
				return;
			}
			coverUrl = uploaded.data;
		}

		const { error } = await finalizeDraft({
			id,
			type,
			title,
			subjectId,
			description,
			bodyText,
			coverUrl,
			tagIds
		});

		sending = false;
		if (error) {
			formError = error;
			return;
		}
		sent = true;
		try {
			localStorage.removeItem(AUTOSAVE_KEY);
		} catch {
			// Non-blocking.
		}
		title = '';
		description = '';
		bodyText = '';
		tagIds = [];
		coverFile = null;
		if (coverPreview) URL.revokeObjectURL(coverPreview);
		coverPreview = null;
		draftId = null;
		step = 1;
		goto(resolve('/contribute'));
	}

	// Bank Question Submit Handler
	async function submitSoal(event: Event) {
		event.preventDefault();
		if (sendingSoal) return;
		sendingSoal = true;
		formErrorSoal = null;

		const { error } = await submitBankQuestion({
			subjectId,
			topic,
			difficulty,
			text,
			options,
			correctIndex,
			explanation
		});

		sendingSoal = false;
		if (error) {
			formErrorSoal = error;
			return;
		}
		sentSoal = true;
		subjectId = null;
		topic = '';
		text = '';
		options = ['', '', '', ''];
		correctIndex = 0;
		explanation = '';
		goto(resolve('/contribute'));
	}
</script>

<div class="mx-auto w-full max-w-5xl pb-24">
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
			<h1 class="mt-3 text-2xl font-bold text-slate-900">Buat kontribusi</h1>
		</div>
		<EmptyState
			icon={PenLine}
			title="Khusus Kontributor"
			description="Menulis dibuka untuk peran Kontributor ke atas. Hubungi admin untuk upgrade."
		/>
	{:else}
		<div class="py-4">
			<a
				href={resolve('/contribute')}
				class="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-800"
			>
				<ArrowLeft size={14} aria-hidden="true" /> Contribute
			</a>
			<h1 class="mt-8 text-3xl font-semibold tracking-tight text-slate-900">
				Apa yang ingin kamu bagikan?
			</h1>
			{#if kirimKind === 'tulisan'}
				<div
					aria-label="Tahapan kontribusi"
					class="mt-7 flex items-center gap-3 text-sm font-medium"
				>
					<span
						class="inline-flex items-center gap-2 {step === 1
							? 'text-slate-800'
							: 'text-slate-400'}"
					>
						<span
							class="flex size-6 items-center justify-center rounded-full text-xs font-bold {step ===
							1
								? 'bg-primary-600 text-white'
								: 'bg-slate-100 text-slate-400'}"
						>
							1
						</span>
						Deskripsi
					</span>
					<span class="h-px flex-1 bg-slate-200" aria-hidden="true"></span>
					<span
						class="inline-flex items-center gap-2 {step === 2
							? 'text-slate-800'
							: 'text-slate-400'}"
					>
						<span
							class="flex size-6 items-center justify-center rounded-full text-xs font-bold {step ===
							2
								? 'bg-primary-600 text-white'
								: 'bg-slate-100 text-slate-400'}"
						>
							2
						</span>
						Isi
					</span>
				</div>
			{/if}
		</div>

		<section aria-label="Tulis" id="kirim" class="mb-5 scroll-mt-4">
			{#if sent}
				<p class="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700" role="status">
					Terkirim sebagai draft.
				</p>
			{/if}
			{#if sentSoal}
				<p class="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700" role="status">
					Soal terkirim sebagai draft.
				</p>
			{/if}
			<div class="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
				<button
					type="button"
					onclick={() => {
						kirimKind = 'tulisan';
						step = 1;
					}}
					aria-pressed={kirimKind === 'tulisan'}
					class="rounded-lg py-2 text-sm font-semibold transition-colors {kirimKind === 'tulisan'
						? 'bg-white text-slate-800 shadow-sm'
						: 'text-slate-500 hover:text-slate-700'}"
				>
					Tulisan
				</button>
				<button
					type="button"
					onclick={() => (kirimKind = 'soal')}
					aria-pressed={kirimKind === 'soal'}
					class="rounded-lg py-2 text-sm font-semibold transition-colors {kirimKind === 'soal'
						? 'bg-white text-slate-800 shadow-sm'
						: 'text-slate-500 hover:text-slate-700'}"
				>
					Soal
				</button>
			</div>

			{#if kirimKind === 'soal'}
				<form
					onsubmit={submitSoal}
					class="flex flex-col gap-5 rounded-3xl border border-primary-100 bg-white p-5 shadow-sm sm:p-8"
				>
					{#if formErrorSoal}
						<p class="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-600" role="alert">
							{formErrorSoal}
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
						Topik (opsional)
						<input
							type="text"
							bind:value={topic}
							maxlength={80}
							placeholder="mis. Persamaan kuadrat"
							class="h-11 w-full rounded-xl border border-primary-100 bg-white px-4 text-sm text-slate-800 transition outline-none placeholder:text-slate-400 focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
						/>
					</label>
					<label class="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
						Teks soal
						<textarea
							required
							bind:value={text}
							rows={3}
							class="w-full resize-y rounded-xl border border-primary-100 bg-white px-4 py-3 text-sm leading-6 text-slate-800 transition outline-none placeholder:text-slate-400 focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
						></textarea>
					</label>
					<fieldset class="flex flex-col gap-2">
						<legend class="text-sm font-medium text-slate-700">
							Pilihan jawaban (centang yang benar)
						</legend>
						{#each [0, 1, 2, 3] as i (i)}
							<label class="flex items-center gap-2">
								<input
									type="radio"
									name="correct"
									checked={correctIndex === i}
									onchange={() => (correctIndex = i)}
									aria-label="Tandai pilihan {i + 1} sebagai jawaban benar"
									class="h-4 w-4 accent-primary-600"
								/>
								<input
									type="text"
									bind:value={options[i]}
									placeholder="Pilihan {i + 1}"
									aria-label="Pilihan jawaban {i + 1}"
									class="h-11 w-full rounded-xl border border-primary-100 bg-white px-4 text-sm text-slate-800 transition outline-none placeholder:text-slate-400 focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
								/>
							</label>
						{/each}
					</fieldset>
					<label class="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
						Pembahasan (opsional)
						<textarea
							bind:value={explanation}
							rows={2}
							class="w-full resize-y rounded-xl border border-primary-100 bg-white px-4 py-3 text-sm leading-6 text-slate-800 transition outline-none placeholder:text-slate-400 focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
						></textarea>
					</label>
					<button
						type="submit"
						disabled={sendingSoal}
						class="h-11 w-full rounded-xl bg-primary-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 disabled:bg-slate-200 disabled:text-slate-400"
					>
						{sendingSoal ? 'Mengirim...' : 'Kirim'}
					</button>
				</form>
			{:else if step === 1}
				<div
					class="flex flex-col gap-5 rounded-3xl border border-primary-100 bg-white p-5 shadow-sm sm:p-8"
				>
					<button
						type="button"
						onclick={() => coverInput?.click()}
						class="group flex min-h-32 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border-2 border-dashed border-primary-100 bg-slate-50 px-4 py-6 text-center transition hover:border-primary-200 hover:bg-primary-50/40"
					>
						{#if coverPreview}
							<img src={coverPreview} alt="Pratinjau sampul" class="max-h-48 w-full object-cover" />
						{:else}
							<span
								class="text-xs font-medium text-slate-400 transition group-hover:text-primary-600"
								>+ Sampul (opsional, maks 2MB)</span
							>
						{/if}
					</button>
					<input
						bind:this={coverInput}
						type="file"
						accept="image/*"
						class="hidden"
						onchange={onCoverPicked}
						aria-label="Pilih gambar sampul"
					/>
					<div class="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
						<button
							type="button"
							onclick={() => (type = 'article')}
							aria-pressed={type === 'article'}
							class="rounded-lg py-2 text-sm font-semibold transition-colors {type === 'article'
								? 'bg-white text-slate-800 shadow-sm'
								: 'text-slate-500 hover:text-slate-700'}"
						>
							Artikel
						</button>
						<button
							type="button"
							onclick={() => (type = 'learning')}
							aria-pressed={type === 'learning'}
							class="rounded-lg py-2 text-sm font-semibold transition-colors {type === 'learning'
								? 'bg-white text-slate-800 shadow-sm'
								: 'text-slate-500 hover:text-slate-700'}"
						>
							Materi
						</button>
					</div>
					<label class="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
						Judul
						<input
							type="text"
							required
							maxlength={200}
							bind:value={title}
							placeholder="Judul tulisanmu"
							class="h-11 w-full rounded-xl border border-primary-100 bg-white px-4 text-sm text-slate-800 transition outline-none placeholder:text-slate-400 focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
						/>
					</label>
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
						Deskripsi singkat
						<textarea
							bind:value={description}
							maxlength={300}
							rows={3}
							placeholder="Ceritakan singkat apa yang akan dibagikan..."
							class="w-full resize-y rounded-xl border border-primary-100 bg-white px-4 py-3 text-sm leading-6 text-slate-800 transition outline-none placeholder:text-slate-400 focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
						></textarea>
					</label>
					<fieldset class="flex flex-col gap-3">
						<legend
							class="flex w-full items-center justify-between text-sm font-medium text-slate-700"
						>
							<span>Tag</span>
							{#if tagIds.length > 0}
								<span class="text-xs font-normal text-slate-400">{tagIds.length} dipilih</span>
							{/if}
						</legend>
						<div class="flex flex-wrap items-center gap-1.5">
							{#each allTags as tag (tag.id)}
								<button
									type="button"
									onclick={() => toggleTag(tag.id)}
									aria-pressed={tagIds.includes(tag.id)}
									class="rounded-full px-3 py-1 text-xs transition focus:outline-none {tagIds.includes(
										tag.id
									)
										? 'bg-primary-600 font-medium text-white'
										: 'bg-slate-100 text-slate-500 hover:bg-slate-200'}"
								>
									#{tag.name}
								</button>
							{/each}
						</div>
						<div class="flex gap-2">
							<input
								type="text"
								bind:value={newTag}
								maxlength={40}
								placeholder="Tag baru…"
								aria-label="Tag baru"
								class="h-11 min-w-0 flex-1 rounded-xl border border-primary-100 bg-white px-4 text-sm text-slate-800 transition outline-none placeholder:text-slate-400 focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
							/>
							<button
								type="button"
								onclick={addTag}
								class="h-11 shrink-0 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
							>
								Tambah
							</button>
						</div>
					</fieldset>
					{#if formError}
						<p class="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-600" role="alert">
							{formError}
						</p>
					{/if}
					<button
						type="button"
						onclick={goStep2}
						class="h-11 w-full rounded-xl bg-primary-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700"
					>
						Lanjut
					</button>
				</div>
			{:else}
				<div
					class="flex flex-col gap-4 rounded-3xl border border-primary-100 bg-white p-5 shadow-sm sm:p-8"
				>
					<div class="flex flex-wrap items-center gap-1" role="toolbar" aria-label="Format tulisan">
						<div
							class="mr-1 flex items-center gap-1 rounded-lg bg-slate-50 p-1"
							role="group"
							aria-label="Judul"
						>
							<button
								type="button"
								onclick={() => insertAtCursor('\n\n# ', 0)}
								title="Judul 1"
								aria-label="Judul 1"
								class="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-800 hover:shadow-sm"
							>
								<Heading1 size={16} aria-hidden="true" />
							</button>
							<button
								type="button"
								onclick={() => insertAtCursor('\n\n## ', 0)}
								title="Judul 2"
								aria-label="Judul 2"
								class="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-800 hover:shadow-sm"
							>
								<Heading2 size={16} aria-hidden="true" />
							</button>
							<button
								type="button"
								onclick={() => insertAtCursor('\n\n### ', 0)}
								title="Judul 3"
								aria-label="Judul 3"
								class="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-800 hover:shadow-sm"
							>
								<Heading3 size={16} aria-hidden="true" />
							</button>
						</div>
						<div
							class="mr-1 flex items-center gap-1 rounded-lg bg-slate-50 p-1"
							role="group"
							aria-label="Penekanan"
						>
							<button
								type="button"
								onclick={() => insertAtCursor('**teks**', 2)}
								title="Tebal"
								aria-label="Tebal"
								class="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-800 hover:shadow-sm"
							>
								<Bold size={16} aria-hidden="true" />
							</button>
							<button
								type="button"
								onclick={() => insertAtCursor('*teks*', 1)}
								title="Miring"
								aria-label="Miring"
								class="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-800 hover:shadow-sm"
							>
								<Italic size={16} aria-hidden="true" />
							</button>
						</div>
						<div
							class="mr-1 flex items-center gap-1 rounded-lg bg-slate-50 p-1"
							role="group"
							aria-label="Struktur"
						>
							<button
								type="button"
								onclick={() => insertAtCursor('\n\n- ', 0)}
								title="Daftar poin"
								aria-label="Daftar poin"
								class="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-800 hover:shadow-sm"
							>
								<List size={16} aria-hidden="true" />
							</button>
							<button
								type="button"
								onclick={() => insertAtCursor('\n\n1. ', 0)}
								title="Daftar bernomor"
								aria-label="Daftar bernomor"
								class="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-800 hover:shadow-sm"
							>
								<ListOrdered size={16} aria-hidden="true" />
							</button>
							<button
								type="button"
								onclick={() => insertAtCursor('\n\n> ', 0)}
								title="Kutipan"
								aria-label="Kutipan"
								class="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-800 hover:shadow-sm"
							>
								<Quote size={16} aria-hidden="true" />
							</button>
						</div>
						<div
							class="flex items-center gap-1 rounded-lg bg-slate-50 p-1"
							role="group"
							aria-label="Media"
						>
							<button
								type="button"
								onclick={() => insertAtCursor('\n\n![gambar]()', 1)}
								title="Sisipkan gambar (tautan)"
								aria-label="Sisipkan gambar"
								class="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-800 hover:shadow-sm"
							>
								<ImagePlus size={16} aria-hidden="true" />
							</button>
							<button
								type="button"
								onclick={() => imageInput?.click()}
								title="Unggah gambar"
								aria-label="Unggah gambar"
								class="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-800 hover:shadow-sm"
							>
								<Upload size={16} aria-hidden="true" />
							</button>
						</div>
					</div>
					<input
						bind:this={imageInput}
						type="file"
						accept="image/*"
						class="hidden"
						onchange={onBodyImagePicked}
						aria-label="Pilih gambar isi"
					/>
					<textarea
						bind:this={bodyEl}
						bind:value={bodyText}
						rows={12}
						placeholder={type === 'learning'
							? 'Mulai tulis materi belajarmu di sini...'
							: 'Mulai tulis artikelmu di sini...'}
						class="w-full resize-y rounded-xl border border-primary-100 bg-white px-4 py-3 font-mono text-[13px] leading-relaxed text-slate-800 transition outline-none placeholder:text-slate-400 focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
					></textarea>
					{#if formError}
						<p class="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-600" role="alert">
							{formError}
						</p>
					{/if}
					<div class="flex flex-col gap-2 sm:flex-row">
						<button
							type="button"
							onclick={() => (step = 1)}
							class="inline-flex h-11 items-center gap-2 self-start rounded-lg px-3 text-sm font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 focus:outline-none sm:self-auto"
						>
							<ArrowLeft size={16} aria-hidden="true" />Kembali ke detail
						</button>
						<button
							type="button"
							onclick={publish}
							disabled={sending}
							class="h-11 flex-1 rounded-xl bg-primary-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 disabled:bg-slate-200 disabled:text-slate-400"
						>
							{sending ? 'Mengirim...' : 'Kirim kontribusi'}
						</button>
					</div>
					<p class="text-xs leading-5 text-slate-400">
						Terkirim sebagai draft dan masuk antrean review.
					</p>
				</div>
			{/if}
		</section>
	{/if}
</div>
