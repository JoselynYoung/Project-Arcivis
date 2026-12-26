<script lang="ts">
	import { untrack } from 'svelte';
	import { Bookmark, BookOpen } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import type { Article } from '#lib/services/articles';
	import { getBookmarkIds, toggleBookmark as toggleBookmarkRequest } from '#lib/services/bookmarks';
	import type { PageData } from './$types';
	import FilterBar from '#lib/components/FilterBar.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import AuthNotice from '#lib/components/AuthNotice.svelte';

	const kategoriOptions = [
		'Semua Kategori',
		'Opini',
		'Tips Belajar',
		'Berita Kampus',
		'Review Buku',
		'Karir'
	];
	const sortOptions = [
		{ id: 'terbaru', label: 'Terbaru' },
		{ id: 'terlama', label: 'Terlama' },
		{ id: 'az', label: 'Abjad A-Z' },
		{ id: 'za', label: 'Abjad Z-A' },
		{ id: 'populer', label: 'Paling Populer' }
	];

	let searchQuery = $state('');
	let selectedKategori = $state('Semua Kategori');
	let selectedSort = $state('terbaru');
	let isSortDropdownOpen = $state(false);
	let authNotice = $state(false);

	let { data }: { data: PageData } = $props();
	let listArticles = $state<Article[]>(untrack(() => data.articles ?? []));

	$effect(() => {
		let cancelled = false;
		getBookmarkIds().then(({ data: ids, error }) => {
			if (error) console.error('Failed to load bookmarks:', error);
			if (cancelled || ids.size === 0) return;
			listArticles = listArticles.map((article) =>
				ids.has(article.id) ? { ...article, isBookmark: true } : article
			);
		});
		return () => {
			cancelled = true;
		};
	});

	const filteredArticles = $derived(
		listArticles
			.filter((a) => {
				const matchQuery =
					searchQuery.trim() === '' ||
					a.judul.toLowerCase().includes(searchQuery.toLowerCase()) ||
					a.deskripsi.toLowerCase().includes(searchQuery.toLowerCase());
				const matchKategori =
					selectedKategori === 'Semua Kategori' || a.kategori === selectedKategori;
				return matchQuery && matchKategori;
			})
			.sort((a, b) => {
				switch (selectedSort) {
					case 'terbaru':
						return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
					case 'terlama':
						return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
					case 'az':
						return a.judul.localeCompare(b.judul);
					case 'za':
						return b.judul.localeCompare(a.judul);
					case 'populer':
						return b.dibaca - a.dibaca;
					default:
						return 0;
				}
			})
	);

	async function toggleBookmark(id: string) {
		const { saved, signedIn, error } = await toggleBookmarkRequest(id);

		if (error) {
			console.error('Failed to toggle bookmark:', error);
			if (!signedIn) authNotice = true;
			return;
		}

		listArticles = listArticles.map((article) =>
			article.id === id ? { ...article, isBookmark: saved } : article
		);
	}

	function resetFilters() {
		searchQuery = '';
		selectedKategori = 'Semua Kategori';
		selectedSort = 'terbaru';
	}
</script>

<svelte:head>
	<title>Artikel · Arcivis</title>
</svelte:head>

<div class="box-border w-full max-w-full">
	<div class="mb-3">
		<h1 class="text-3xl leading-snug font-bold text-slate-800">Artikel</h1>
		<p class="mt-1 text-sm text-slate-500">
			Baca artikel tentang tips belajar, kampus, dan karier.
		</p>
	</div>
	<FilterBar
		searchPlaceholder="Cari artikel, topik, atau kategori..."
		filterOptions={kategoriOptions}
		bind:selectedFilter={selectedKategori}
		{sortOptions}
		bind:selectedSort
		bind:searchQuery
		bind:isSortDropdownOpen
		onReset={resetFilters}
	/>
	{#if authNotice}
		<AuthNotice />
	{/if}

	{#if data.articlesError}
		<EmptyState
			icon={BookOpen}
			title="Artikel Tidak Dapat Dimuat"
			description="Terjadi masalah saat memuat artikel. Coba lagi nanti."
			onReset={resetFilters}
		/>
	{:else if filteredArticles.length > 0}
		<div class="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
			{#each filteredArticles as article (article.id)}
				<div
					class="group hover:border-primary-300 relative flex flex-col rounded-xl border-2 border-slate-100 bg-white p-3 shadow-sm transition-[box-shadow,border-color] hover:shadow-md"
				>
					<a
						href={resolve('/articles/[id]', { id: String(article.id) })}
						aria-label="{article.judul}, {article.kategori}"
						class="flex flex-1 cursor-pointer flex-col no-underline"
					>
						<div
							class="mb-3 h-28 w-full rounded-lg sm:h-32 {article.badgeWarna} flex items-center justify-center"
						>
							<BookOpen size={28} class="opacity-40" />
						</div>

						<p class="mb-1 text-xs font-medium text-slate-500">{article.kategori}</p>
						<p class="line-clamp-2 text-sm leading-snug font-medium text-slate-800">
							{article.judul}
						</p>

						<div class="mt-auto flex items-center justify-between pt-3 text-xs text-slate-500">
							<span>{article.author}</span>
							<span
								class="font-semibold text-primary-700 opacity-100 transition-[opacity,translate] md:opacity-0 md:group-hover:translate-x-0.5 md:group-hover:opacity-100"
							>
								Detail &rarr;
							</span>
						</div>
					</a>

					<button
						type="button"
						onclick={() => toggleBookmark(article.id)}
						aria-label={article.isBookmark ? 'Hapus bookmark' : 'Simpan bookmark'}
						class="absolute top-5 right-5 z-10 rounded-lg bg-white/80 p-1.5 text-slate-400 shadow-sm transition-colors before:absolute before:-inset-2 before:content-[''] hover:bg-white hover:text-slate-600 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
					>
						<Bookmark size={16} class={article.isBookmark ? 'fill-amber-400 text-amber-500' : ''} />
					</button>
				</div>
			{/each}
		</div>
	{:else}
		<EmptyState
			icon={BookOpen}
			title="Artikel Tidak Ditemukan"
			description="Tidak ada artikel yang sesuai dengan kata kunci atau filter yang Anda pilih."
			onReset={resetFilters}
		/>
	{/if}
</div>
