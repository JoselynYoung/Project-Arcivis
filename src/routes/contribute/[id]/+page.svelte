<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import {
		PenLine,
		ChevronDown,
		Heading1,
		Heading2,
		Heading3,
		Heading4,
		Heading5,
		Heading6,
		Bold,
		Italic,
		Quote,
		List,
		ListOrdered,
		Sigma,
		Upload
	} from '@lucide/svelte';
	import { getPublicSubjects } from '#lib/services/subjects';
	import { updateOwnContent, docToPlainText } from '#lib/services/revisions';
	import { uploadBodyImage } from '#lib/services/contributions';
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

<div class="mx-auto w-full max-w-2xl pb-12">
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
							</button>
							<button
								type="button"
								onclick={() => insertAtCursor('\n\n#### ', 0)}
								title="Judul 4"
								aria-label="Judul 4"
								class="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-800 hover:shadow-sm"
							>
								<Heading4 size={16} aria-hidden="true" />
							</button>
							<button
								type="button"
								onclick={() => insertAtCursor('\n\n##### ', 0)}
								title="Judul 5"
								aria-label="Judul 5"
								class="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-800 hover:shadow-sm"
							>
								<Heading5 size={16} aria-hidden="true" />
							</button>
							<button
								type="button"
								onclick={() => insertAtCursor('\n\n###### ', 0)}
								title="Judul 6"
								aria-label="Judul 6"
								class="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-800 hover:shadow-sm"
							>
								<Heading6 size={16} aria-hidden="true" />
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
							class="mr-1 flex items-center gap-1 rounded-lg bg-slate-50 p-1"
							role="group"
							aria-label="Rumus"
						>
							<button
								type="button"
								onclick={() => insertAtCursor('\n\n$$$$', 2)}
								title="Rumus matematika"
								aria-label="Rumus matematika"
								class="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-800 hover:shadow-sm"
							>
								<Sigma size={16} aria-hidden="true" />
							</button>
						</div>
						<div
							class="flex items-center gap-1 rounded-lg bg-slate-50 p-1"
							role="group"
							aria-label="Media"
						>
							<button
								type="button"
								onclick={() => bodyImageInput?.click()}
								title="Sisipkan gambar"
								aria-label="Sisipkan gambar"
								class="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-800 hover:shadow-sm"
							>
								<Upload size={16} aria-hidden="true" />
							</button>
						</div>
					</div>
					<input
						bind:this={bodyImageInput}
						type="file"
						accept="image/*"
						class="hidden"
						onchange={onBodyImagePicked}
						aria-label="Pilih gambar isi"
					/>
					<textarea
						bind:this={bodyEl}
						aria-labelledby="edit-body-label"
						required
						bind:value={bodyText}
						rows={10}
						class="w-full resize-y rounded-xl border border-primary-100 bg-white px-4 py-3 font-mono text-[13px] leading-relaxed text-slate-800 transition outline-none placeholder:text-slate-400 focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
					></textarea>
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
