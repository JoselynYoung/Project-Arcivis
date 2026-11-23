<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { PenLine, ChevronDown } from '@lucide/svelte';
	import EditorToolbar from '#lib/components/EditorToolbar.svelte';
	import ContentBody from '#lib/components/ContentBody.svelte';
	import { getPublicSubjects } from '#lib/services/subjects';
	import { updateOwnContent, docToPlainText } from '#lib/services/revisions';
	import { buildDraftBody, uploadBodyImage } from '#lib/services/contributions';
	import type { Json } from '#lib/types/database.types';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const content = $derived(data.content);
	let title = $state('');
	let description = $state('');
	let bodyText = $state('');
	let bodyEl = $state<HTMLTextAreaElement | null>(null);
	let bodyImageInput = $state<HTMLInputElement | null>(null);
	let loaded = $state(false);
	let subjects = $state<{ id: string; name: string }[]>([]);
	let subjectId = $state<string | null>(null);
	let saving = $state(false);
	let error = $state<string | null>(null);
	let saved = $state(false);

	$effect(() => {
		if (!content || loaded) return;
		loaded = true;
		title = content.title;
		description = content.description;
		subjectId = content.subjectId;
		bodyText = docToPlainText(content.body);
		getPublicSubjects().then(({ data: list, error: subjectsError }) => {
			if (subjectsError) console.error('Failed to load subjects:', subjectsError);
			else subjects = list;
		});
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

	// Body Image Upload Handler
	async function onBodyImagePicked(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0] ?? null;
		input.value = '';
		if (!file || !content) return;
		const { data: path, error: uploadError } = await uploadBodyImage(file, content.id);
		if (uploadError || !path) {
			error = uploadError ?? 'Gagal mengunggah gambar.';
			return;
		}
		insertAtCursor(`\n\n![gambar](${path})\n\n`);
	}

	// Live Preview — re-renders bodyText on every keystroke; upload-independent.
	function toPreviewBody(text: string): Json | null {
		if (text.trim().length === 0) return null;
		try {
			return buildDraftBody(text);
		} catch {
			return null;
		}
	}
	let previewBody = $derived(toPreviewBody(bodyText));

	async function submit(event: Event) {
		event.preventDefault();
		if (saving || !content) return;
		saving = true;
		error = null;

		const result = await updateOwnContent(content.id, {
			title,
			description,
			bodyText,
			subjectId
		});

		saving = false;

		if (result.error) {
			error = result.error;
			return;
		}

		await goto(resolve('/profile'));
	}
</script>

<div class="mx-auto w-full max-w-5xl pb-12">
	{#if data.contentError}
		<div class="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
			<h1 class="mb-2 text-xl font-bold text-slate-800">Tulisan Tidak Dapat Dimuat</h1>
			<p class="text-sm text-slate-500">{data.contentError}</p>
		</div>
	{:else if !content}
		<div class="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
			<h1 class="mb-2 text-xl font-bold text-slate-800">Tulisan Tidak Ditemukan</h1>
			<p class="text-sm text-slate-500">Hanya penulis yang bisa mengubah tulisannya.</p>
		</div>
	{:else}
		<div class="rounded-3xl border border-primary-100 bg-white p-5 shadow-sm sm:p-8">
			<h1 class="mb-1 flex items-center gap-2 text-xl font-bold text-slate-800">
				<PenLine size={20} class="text-primary-600" /> Ubah tulisan
			</h1>
			<p class="mb-6 text-sm text-slate-500">
				Perubahan tersimpan sebagai draft baru di riwayat. Kirim ulang untuk review bila sudah pas.
			</p>

			{#if error}
				<p class="mb-4 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-600" role="alert">
					{error}
				</p>
			{/if}

			<form onsubmit={submit} class="flex flex-col gap-5">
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
				<div class="flex flex-col gap-1.5">
					<span id="edit-body-label" class="text-sm font-medium text-slate-700">Isi tulisan</span>
					<EditorToolbar onInsert={insertAtCursor} onUpload={() => bodyImageInput?.click()} />
					<input
						bind:this={bodyImageInput}
						type="file"
						accept="image/*"
						class="hidden"
						onchange={onBodyImagePicked}
						aria-label="Pilih gambar isi"
					/>
					<div class="grid items-start gap-4 lg:grid-cols-2">
						<textarea
							bind:this={bodyEl}
							aria-labelledby="edit-body-label"
							required
							bind:value={bodyText}
							rows={10}
							class="w-full resize-y rounded-xl border border-primary-100 bg-white px-4 py-3 font-mono text-[13px] leading-relaxed text-slate-800 transition outline-none placeholder:text-slate-400 focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
						></textarea>
						<div class="flex flex-col gap-1.5 lg:sticky lg:top-4" aria-live="polite">
							<span class="text-sm font-medium text-slate-700">Pratinjau langsung</span>
							{#if previewBody}
								<div class="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
									<ContentBody body={previewBody} editorSchemaVersion={1} />
								</div>
							{:else}
								<p
									class="rounded-xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-400"
								>
									Pratinjau muncul saat kamu mengetik — tanpa perlu mengunggah dulu.
								</p>
							{/if}
						</div>
					</div>
				</div>
				<button
					type="submit"
					disabled={saving}
					class="h-11 w-full rounded-xl bg-primary-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 disabled:bg-slate-200 disabled:text-slate-400"
				>
					{saving ? 'Menyimpan...' : saved ? 'Tersimpan' : 'Simpan perubahan'}
				</button>
			</form>
		</div>
	{/if}
</div>
