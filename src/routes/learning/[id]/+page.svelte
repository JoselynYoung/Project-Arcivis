<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowLeft, BookOpen, User, Bookmark, Share2, Sparkles } from '@lucide/svelte';
	import { ROUTES } from '#lib/constants/routes';
	import type { PageData } from './$types';
	import { getBookmarkIds, toggleBookmark as toggleBookmarkRequest } from '#lib/services/bookmarks';
	import AuthNotice from '#lib/components/AuthNotice.svelte';
	import CommentSection from '#lib/components/CommentSection.svelte';
	import RevisionHistory from '#lib/components/RevisionHistory.svelte';
	import ReportButton from '#lib/components/ReportButton.svelte';

	let { data }: { data: PageData } = $props();
	const material = $derived(data.material);

	let isBookmarked = $state(false);
	let authNotice = $state(false);

	$effect(() => {
		let cancelled = false;
		const id = material?.id;
		getBookmarkIds().then(({ data: ids, error }) => {
			if (error) console.error('Failed to load bookmarks:', error);
			if (cancelled || !id) return;
			isBookmarked = ids.has(id);
		});
		return () => {
			cancelled = true;
		};
	});

	async function toggleBookmark() {
		if (!material) return;

		const { saved, signedIn, error } = await toggleBookmarkRequest(material.id);

		if (error) {
			console.error('Failed to toggle bookmark:', error);
			if (!signedIn) authNotice = true;
			return;
		}

		isBookmarked = saved;
	}
</script>

<svelte:head>
	<title>{material?.judul ? `${material.judul} · ` : ''}Materi · Arcivis</title>
</svelte:head>

<div class="mx-auto w-full max-w-4xl pb-12">
	<!-- Back Button & Breadcrumb Navigation -->
	<div class="mb-6 flex items-center justify-between">
		<a
			href={resolve(ROUTES.learning)}
			class="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-primary-700"
		>
			<ArrowLeft size={18} />
			<span>Kembali ke Daftar Materi</span>
		</a>

		<div class="flex items-center gap-2">
			<button
				type="button"
				onclick={toggleBookmark}
				aria-label="Simpan ke Bookmark"
				class="relative rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm transition-colors before:absolute before:-inset-1 before:content-[''] hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
			>
				<Bookmark size={18} class={isBookmarked ? 'fill-amber-400 text-amber-500' : ''} />
			</button>
			{#if material}
				<ReportButton contentId={material.id} />
			{/if}
			<button
				type="button"
				aria-label="Bagikan Halaman"
				class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-500 transition-colors hover:text-slate-800 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
			>
				<Share2 size={18} />
			</button>
		</div>
	</div>
	{#if authNotice}
		<AuthNotice />
	{/if}

	{#if !material}
		<div class="rounded-3xl border border-slate-200 bg-white p-12 text-center">
			<div
				class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500"
			>
				<BookOpen size={28} />
			</div>
			<h2 class="mb-2 text-xl font-bold text-slate-800">
				{data.learningError ? 'Materi Tidak Dapat Dimuat' : 'Materi Tidak Ditemukan'}
			</h2>
			<p class="mb-6 text-sm text-slate-500">
				{data.learningError
					? 'Terjadi masalah saat memuat materi. Coba lagi nanti.'
					: 'Materi pelajaran yang Anda cari tidak tersedia atau telah dipindahkan.'}
			</p>
			<a
				href={resolve(ROUTES.learning)}
				class="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700"
			>
				Lihat Semua Materi
			</a>
		</div>
	{:else}
		<!-- Main Detail Layout (Book / Detail Pattern) -->
		<div class="grid grid-cols-1 items-start gap-8 md:grid-cols-12">
			<!-- Left Column: Thumbnail / Cover Showcase -->
			<div class="md:col-span-5 lg:col-span-4">
				<div class="sticky top-6">
					<div class="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm">
						<div
							class="relative mb-5 flex aspect-3/4 w-full flex-col items-center justify-center overflow-hidden rounded-2xl p-6 text-white shadow-inner {material.badgeWarna.includes(
								'primary'
							)
								? 'bg-linear-to-br from-primary-600 to-primary-800'
								: material.badgeWarna.includes('cyan')
									? 'bg-linear-to-br from-cyan-600 to-cyan-800'
									: material.badgeWarna.includes('emerald')
										? 'bg-linear-to-br from-emerald-600 to-emerald-800'
										: material.badgeWarna.includes('amber')
											? 'bg-linear-to-br from-amber-600 to-amber-800'
											: material.badgeWarna.includes('rose')
												? 'bg-linear-to-br from-rose-600 to-rose-800'
												: material.badgeWarna.includes('indigo')
													? 'bg-linear-to-br from-indigo-600 to-indigo-800'
													: 'bg-linear-to-br from-purple-600 to-purple-800'}"
						>
							<div class="absolute inset-0 bg-white/10 backdrop-blur-[2px]"></div>

							<div class="relative z-10 flex flex-col items-center">
								<div
									class="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/30 bg-white/20 backdrop-blur-md"
								>
									<BookOpen size={36} class="text-white" />
								</div>
								<span
									class="mb-2 rounded-full bg-white/20 px-3 py-1 text-xs font-bold tracking-wider text-white uppercase"
								>
									{material.mapel}
								</span>
							</div>
						</div>

						<!-- Action CTA Button -->
						<div class="flex flex-col gap-3">
							<a
								href={resolve('/learning/[id]/read', { id: String(material.id) })}
								class="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-6 py-3.5 text-base font-bold text-white no-underline shadow-md transition-[background-color,box-shadow] hover:bg-primary-700 hover:shadow-lg"
							>
								<Sparkles size={18} />
								<span>Pelajari</span>
							</a>
							<button
								type="button"
								onclick={() => alert('Fitur unduh PDF segera hadir')}
								class="w-full rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
							>
								Unduh PDF
							</button>
						</div>
					</div>
				</div>
			</div>

			<!-- Right Column: Metadata & Detailed Overview -->
			<div class="space-y-6 md:col-span-7 lg:col-span-8">
				<!-- Header info -->
				<div class="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
					<div class="flex items-center gap-2">
						<span class="rounded-full px-3 py-1 text-xs font-semibold {material.badgeWarna}">
							{material.mapel}
						</span>
					</div>

					<h1 class="text-2xl leading-tight font-extrabold text-slate-900 sm:text-3xl">
						{material.judul}
					</h1>

					<p class="text-base leading-relaxed text-slate-600">
						{material.deskripsi}
					</p>

					<!-- Metadata bar -->
					<div
						class="flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-600"
					>
						<User size={16} class="shrink-0 text-primary-600" />
						<div>
							<p class="text-slate-500">Penyusun</p>
							<p class="font-medium text-slate-700">{material.author}</p>
						</div>
					</div>

					{#if material.topics && material.topics.length > 0}
						<div class="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
							<p class="w-full text-xs font-semibold text-slate-500">Topik & Konsep Kunci</p>
							{#each material.topics as topic (topic)}
								<span
									class="rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700"
								>
									#{topic}
								</span>
							{/each}
						</div>
					{/if}
				</div>

				<!-- Summary Box / Reading Prep -->
				<div class="space-y-3 rounded-3xl border border-primary-100 bg-primary-50/60 p-6 sm:p-8">
					<h2 class="flex items-center gap-2 text-base font-bold text-primary-900">
						<BookOpen size={18} class="text-primary-600" />
						Panduan Pembelajaran
					</h2>
					<ul class="m-0 list-none space-y-3 pl-0 text-sm text-primary-800/90">
						<li class="flex items-start gap-3">
							<span
								class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-700"
							>
								<BookOpen size={14} />
							</span>
							<span class="leading-6"
								>Pelajari setiap bab secara berurutan untuk pemahaman maksimal.</span
							>
						</li>
						<li class="flex items-start gap-3">
							<span
								class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-700"
							>
								<BookOpen size={14} />
							</span>
							<span class="leading-6">Catat poin-poin rumus dan konsep penting selama membaca.</span
							>
						</li>
						<li class="flex items-start gap-3">
							<span
								class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-700"
							>
								<BookOpen size={14} />
							</span>
							<span class="leading-6"
								>Gunakan fitur bookmark jika ingin menyimpan materi untuk diulas kembali.</span
							>
						</li>
					</ul>
				</div>
			</div>
		</div>
		<CommentSection contentId={material.id} />
		<RevisionHistory contentId={material.id} />
	{/if}
</div>
