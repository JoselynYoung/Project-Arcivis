<script lang="ts">
	import { untrack } from 'svelte';
	import { Bookmark, BookOpen } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import type { LearningMaterial } from '#lib/services/learning';
	import { getBookmarkIds, toggleBookmark as toggleBookmarkRequest } from '#lib/services/bookmarks';
	import type { PageData } from './$types';
	import FilterBar from '#lib/components/FilterBar.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import AuthNotice from '#lib/components/AuthNotice.svelte';

	const mapelOptions = [
		'Semua',
		'Matematika',
		'Fisika',
		'Kimia',
		'Biologi',
		'B.Indonesia',
		'B.Inggris',
		'Penalaran'
	];

	const sortOptions = [
		{ id: 'terbaru', label: 'Terbaru' },
		{ id: 'terlama', label: 'Terlama' },
		{ id: 'az', label: 'Abjad (A - Z)' },
		{ id: 'za', label: 'Abjad (Z - A)' },
		{ id: 'populer', label: 'Paling Populer' }
	];

	let searchQuery = $state('');
	let selectedMapel = $state('Semua');
	let selectedSort = $state('terbaru');
	let isSortDropdownOpen = $state(false);
	let authNotice = $state(false);

	let { data }: { data: PageData } = $props();
	let listMateri = $state<LearningMaterial[]>(untrack(() => data.materials ?? []));

	$effect(() => {
		let cancelled = false;
		getBookmarkIds().then(({ data: ids, error }) => {
			if (error) console.error('Failed to load bookmarks:', error);
			if (cancelled || ids.size === 0) return;
			listMateri = listMateri.map((item) =>
				ids.has(item.id) ? { ...item, isBookmark: true } : item
			);
		});
		return () => {
			cancelled = true;
		};
	});

	let filteredMateri = $derived(
		listMateri
			.filter((item) => {
				const matchQuery =
					searchQuery.trim() === '' ||
					item.judul.toLowerCase().includes(searchQuery.toLowerCase()) ||
					item.deskripsi.toLowerCase().includes(searchQuery.toLowerCase()) ||
					item.mapel.toLowerCase().includes(searchQuery.toLowerCase());

				const matchMapel = selectedMapel === 'Semua' || item.mapel === selectedMapel;

				return matchQuery && matchMapel;
			})
			.sort((a, b) => {
				if (selectedSort === 'terbaru') {
					return new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime();
				} else if (selectedSort === 'terlama') {
					return new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime();
				} else if (selectedSort === 'az') {
					return a.judul.localeCompare(b.judul);
				} else if (selectedSort === 'za') {
					return b.judul.localeCompare(a.judul);
				} else if (selectedSort === 'populer') {
					return b.dibaca - a.dibaca;
				}
				return 0;
			})
	);

	async function toggleBookmark(id: string) {
		const { saved, signedIn, error } = await toggleBookmarkRequest(id);

		if (error) {
			console.error('Failed to toggle bookmark:', error);
			if (!signedIn) authNotice = true;
			return;
		}

		listMateri = listMateri.map((item) => (item.id === id ? { ...item, isBookmark: saved } : item));
	}

	function resetFilters() {
		searchQuery = '';
		selectedMapel = 'Semua';
		selectedSort = 'terbaru';
	}
</script>

<svelte:head>
	<title>Materi · Arcivis</title>
</svelte:head>

<div class="box-border w-full max-w-full min-w-0">
	<div class="mb-3">
		<h1 class="text-3xl leading-snug font-bold text-slate-800">Materi</h1>
		<p class="mt-1 text-sm text-slate-500">Temukan materi pelajaran untuk dibaca dan disimpan.</p>
	</div>
	<FilterBar
		searchPlaceholder="Cari materi, topik, atau rumus..."
		filterOptions={mapelOptions}
		bind:selectedFilter={selectedMapel}
		{sortOptions}
		bind:selectedSort
		bind:searchQuery
		bind:isSortDropdownOpen
		onReset={resetFilters}
	/>
	{#if authNotice}
		<AuthNotice />
	{/if}

	{#if data.learningError}
		<EmptyState
			icon={BookOpen}
			title="Materi Tidak Dapat Dimuat"
			description="Terjadi masalah saat memuat materi. Coba lagi nanti."
			onReset={resetFilters}
		/>
	{:else if filteredMateri.length > 0}
		<div class="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
			{#each filteredMateri as item (item.id)}
				<div
					class="group hover:border-primary-300 relative flex flex-col rounded-xl border-2 border-slate-100 bg-white p-3 shadow-sm transition-[box-shadow,border-color] hover:shadow-md"
				>
					<a
						href={resolve('/learning/[id]', { id: String(item.id) })}
						aria-label="{item.judul}, {item.mapel}"
						class="flex flex-1 cursor-pointer flex-col no-underline"
					>
						<div
							class="mb-3 h-28 w-full rounded-lg sm:h-32 {item.badgeWarna} flex items-center justify-center"
						>
							<BookOpen size={28} class="opacity-40" />
						</div>

						<p class="mb-1 line-clamp-1 text-xs font-medium text-slate-500">{item.mapel}</p>
						<p class="line-clamp-2 text-sm leading-snug font-medium text-slate-800 sm:text-base">
							{item.judul}
						</p>

						<div class="mt-auto flex items-center justify-between pt-3 text-xs text-slate-500">
							<span></span>
							<span
								class="font-semibold text-primary-700 opacity-100 transition-[opacity,translate] md:opacity-0 md:group-hover:translate-x-0.5 md:group-hover:opacity-100"
							>
								Detail &rarr;
							</span>
						</div>
					</a>

					<button
						type="button"
						onclick={() => toggleBookmark(item.id)}
						aria-label={item.isBookmark ? 'Hapus bookmark' : 'Simpan bookmark'}
						class="absolute top-5 right-5 z-10 rounded-lg bg-white/80 p-1.5 text-slate-400 shadow-sm transition-colors before:absolute before:-inset-2 before:content-[''] hover:bg-white hover:text-slate-600 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
					>
						<Bookmark size={16} class={item.isBookmark ? 'fill-amber-400 text-amber-500' : ''} />
					</button>
				</div>
			{/each}
		</div>
	{:else}
		<EmptyState
			icon={BookOpen}
			title="Materi Tidak Ditemukan"
			description="Tidak ada materi yang sesuai dengan kata kunci atau filter yang Anda pilih."
			onReset={resetFilters}
		/>
	{/if}
</div>
