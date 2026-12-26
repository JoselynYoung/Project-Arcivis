<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import {
		BookOpen,
		PenLine,
		Plus,
		X,
		CircleHelp,
		FileText,
		Layers,
		ChevronRight
	} from '@lucide/svelte';
	import { ROUTES } from '#lib/constants/routes';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import FilterBar from '#lib/components/FilterBar.svelte';
	import ContentBody from '#lib/components/ContentBody.svelte';
	import InlineMath from '#lib/components/InlineMath.svelte';
	import {
		getMyContributions,
		getSubmissionBody,
		type MyContribution
	} from '#lib/services/contributions';
	import { getMyBankQuestions, type BankQuestion } from '#lib/services/bank';
	import { getMyRole, getProfil, CONTRIBUTOR_ROLES, MODERATOR_ROLES } from '#lib/services/profile';
	import {
		decideReview,
		getReviewNotes,
		type ReviewDecision,
		type ReviewNote
	} from '#lib/services/review';
	import { supabase } from '#lib/services/supabaseClient';

	type TabId = 'soal' | 'article' | 'materi';

	let signedIn = $state<boolean | null>(null);
	let role = $state<string | null>(null);
	const canContribute = $derived(role !== null && CONTRIBUTOR_ROLES.includes(role));

	let questions = $state<BankQuestion[]>([]);
	let mine = $state<MyContribution[]>([]);
	let loadError = $state<string | null>(null);

	let activeTab = $state<TabId>('soal');
	let query = $state('');
	let selectedSort = $state('terbaru');
	let isSortDropdownOpen = $state(false);
	let statusFilter = $state('Semua');
	let composerOpen = $state(false);
	let queueFilter = $state<'pending' | 'all'>('pending');
	let displayName = $state('Saya');
	let detail = $state<{ kind: 'soal' | 'tulisan'; id: string } | null>(null);
	let expandedId = $state<string | null>(null);
	let actingId = $state<string | null>(null);
	let actionError = $state<string | null>(null);
	let detailBody = $state<{ body: unknown; schema: number } | null>(null);
	let detailBodyLoading = $state(false);
	let detailBodyError = $state<string | null>(null);
	let reviewNotes = $state<ReviewNote[]>([]);
	let reviewNotesError = $state<string | null>(null);
	let reviewMessage = $state('');
	let reviewQuote = $state('');

	const isModerator = $derived(role !== null && MODERATOR_ROLES.includes(role));

	// Fetch the submission body when the tulisan dialog opens. RLS decides
	// visibility; failures surface inline instead of blocking the dialog.
	$effect(() => {
		const current = detail;
		detailBody = null;
		detailBodyError = null;
		reviewNotes = [];
		reviewNotesError = null;
		reviewMessage = '';
		reviewQuote = '';
		if (!current || current.kind !== 'tulisan') {
			detailBodyLoading = false;
			return;
		}
		detailBodyLoading = true;
		getSubmissionBody(current.id).then(({ data, error }) => {
			if (detail?.id !== current.id) return;
			detailBodyLoading = false;
			if (error || !data) {
				detailBodyError = error ?? 'Isi tidak dapat dimuat.';
				return;
			}
			detailBody = { body: data.body, schema: data.editorSchemaVersion };
		});
		getReviewNotes(current.id).then(({ data, error }) => {
			if (detail?.id !== current.id) return;
			if (error) {
				reviewNotesError = error;
				return;
			}
			reviewNotes = data;
		});
	});

	const tabMeta: Record<TabId, { label: string; placeholder: string }> = {
		soal: { label: 'Bank soal', placeholder: 'Cari soal, topik, atau materi...' },
		article: { label: 'Article', placeholder: 'Cari artikel atau topik...' },
		materi: { label: 'Materi', placeholder: 'Cari materi atau topik...' }
	};

	const filterOptions = ['Semua', 'Draft', 'Menunggu persetujuan', 'Perlu revisi', 'Ditolak'];

	const sortOptions = [
		{ id: 'terbaru', label: 'Terbaru' },
		{ id: 'terlama', label: 'Terlama' }
	];

	const newestFirst = $derived(selectedSort !== 'terlama');

	// Date Sort Helper
	function sortByDate<T>(list: T[], getDate: (item: T) => string): T[] {
		return [...list].sort((a, b) =>
			newestFirst ? getDate(b).localeCompare(getDate(a)) : getDate(a).localeCompare(getDate(b))
		);
	}

	const inQueue = (status: string) => queueFilter === 'all' || status === 'direview';

	const bankVisible = $derived(
		sortByDate(
			questions.filter(
				(question) =>
					question.status !== 'diverifikasi' &&
					inQueue(question.status) &&
					(statusFilter === 'Semua' || bankStatusLabel(question.status) === statusFilter) &&
					(query.trim() === '' ||
						`${question.text} ${question.topic} ${question.subject}`
							.toLowerCase()
							.includes(query.trim().toLowerCase()))
			),
			(question) => question.createdAt
		)
	);

	const myArticles = $derived(
		sortByDate(
			mine.filter(
				(item) =>
					item.type === 'article' &&
					item.status !== 'diverifikasi' &&
					inQueue(item.status) &&
					(statusFilter === 'Semua' || statusLabel(item.status) === statusFilter) &&
					(query.trim() === '' || item.title.toLowerCase().includes(query.trim().toLowerCase()))
			),
			(item) => item.updatedAt
		)
	);

	const myMateri = $derived(
		sortByDate(
			mine.filter(
				(item) =>
					item.type === 'learning' &&
					item.status !== 'diverifikasi' &&
					inQueue(item.status) &&
					(statusFilter === 'Semua' || statusLabel(item.status) === statusFilter) &&
					(query.trim() === '' || item.title.toLowerCase().includes(query.trim().toLowerCase()))
			),
			(item) => item.updatedAt
		)
	);

	const bankPending = $derived(questions.filter((q) => q.status === 'direview').length);
	const articlesPending = $derived(
		mine.filter((i) => i.type === 'article' && i.status === 'direview').length
	);
	const materiPending = $derived(
		mine.filter((i) => i.type === 'learning' && i.status === 'direview').length
	);
	const activePending = $derived(
		activeTab === 'soal' ? bankPending : activeTab === 'article' ? articlesPending : materiPending
	);

	// Status Label
	function statusLabel(status: MyContribution['status']): string {
		if (status === 'direview') return 'Menunggu persetujuan';
		if (status === 'revisi') return 'Perlu revisi';
		if (status === 'ditolak') return 'Ditolak';
		return 'Draft';
	}

	// Bank Status Label
	function bankStatusLabel(status: string): string {
		if (status === 'direview') return 'Menunggu persetujuan';
		if (status === 'revisi') return 'Perlu revisi';
		if (status === 'ditolak') return 'Ditolak';
		return 'Draft';
	}

	// Status Pill Class
	function statusClass(status: MyContribution['status']): string {
		if (status === 'direview') return 'bg-amber-50 text-amber-700';
		if (status === 'revisi') return 'bg-orange-50 text-orange-700';
		if (status === 'ditolak') return 'bg-red-50 text-red-700';
		return 'bg-slate-100 text-slate-500';
	}

	// Initials + Relative Time
	function initials(name: string): string {
		const parts = name.trim().split(/\s+/).filter(Boolean);
		if (parts.length === 0) return '?';
		if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
		return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
	}

	function timeAgo(iso: string): string {
		const diff = Date.now() - new Date(iso).getTime();
		if (Number.isNaN(diff) || diff < 0) return 'Baru saja';
		const minutes = Math.floor(diff / 60000);
		if (minutes < 1) return 'Baru saja';
		if (minutes < 60) return `${minutes} menit lalu`;
		const hours = Math.floor(minutes / 60);
		if (hours < 24) return `${hours} jam lalu`;
		const days = Math.floor(hours / 24);
		if (days < 7) return `${days} hari lalu`;
		return new Date(iso).toLocaleDateString('id-ID', {
			day: 'numeric',
			month: 'short',
			year: 'numeric'
		});
	}

	$effect(() => {
		supabase.auth.getSession().then(async ({ data }) => {
			signedIn = !!data.session;
			if (data.session) {
				role = await getMyRole();
				const mineResult = await getMyContributions();
				if (!mineResult.error) mine = mineResult.data;
				const profilResult = await getProfil();
				if (profilResult.data) displayName = profilResult.data.nama;
			}
		});
		getMyBankQuestions().then(({ data, error }) => {
			if (error) loadError = error;
			else questions = data;
		});
	});

	// Moderation Decision (moderator only, direview rows only). Optional
	// message/quote rides along and lands in review_notes for the author.
	async function moderate(id: string, decision: ReviewDecision) {
		if (actingId !== null) return;
		actingId = id;
		actionError = null;
		const { error } = await decideReview(id, decision, {
			message: reviewMessage,
			quote: reviewQuote
		});
		actingId = null;
		if (error) {
			actionError = error;
			return;
		}
		mine = mine.map((item) => (item.id === id ? { ...item, status: decision } : item));
		expandedId = null;
		if (detail?.id === id) detail = null;
		reviewMessage = '';
		reviewQuote = '';
	}

	// Author Resubmit (own draft/revisi rows only)
	async function resubmit(id: string) {
		if (actingId !== null) return;
		actingId = id;
		actionError = null;
		const { submitForReview } = await import('#lib/services/review');
		const { error } = await submitForReview(id);
		actingId = null;
		if (error) {
			actionError = error;
			return;
		}
		mine = mine.map((item) => (item.id === id ? { ...item, status: 'direview' } : item));
	}

	// Author Delete (own draft/revisi/ditolak rows; RLS enforces)
	async function removeMine(id: string) {
		if (actingId !== null) return;
		if (!confirm('Hapus kiriman ini permanen? Aksi ini tidak bisa dibatalkan.')) return;
		actingId = id;
		actionError = null;
		const { deleteOwnContent } = await import('#lib/services/contributions');
		const { error } = await deleteOwnContent(id);
		actingId = null;
		if (error) {
			actionError = error;
			return;
		}
		mine = mine.filter((item) => item.id !== id);
		if (detail?.id === id) detail = null;
	}

	// Composer Navigation — web composer is articles-only; bank soal paused,
	// materi/learning arrives via Naskah bundles (see NASKAH-BLUEPRINT.md).
	function openComposer() {
		composerOpen = false;
		goto(resolve('/contribute/new?kind=tulisan&type=article'));
	}

	// Filter Change Handler
	function handleFilterChange(value: string) {
		statusFilter = value;
	}

	// Filter Reset Handler
	function resetFilters() {
		query = '';
		selectedSort = 'terbaru';
		isSortDropdownOpen = false;
		handleFilterChange('Semua');
	}
</script>

<svelte:head>
	<title>Kontribusi · Arcivis</title>
</svelte:head>

<div class="mx-auto w-full max-w-5xl pb-24">
	<div class="mb-6">
		<h1 class="text-3xl leading-snug font-bold text-slate-800">Kontribusi</h1>
		<p class="mt-1 text-sm text-slate-500">
			Kirim soal, artikel, dan materi untuk komunitas Arcivis.
		</p>
	</div>

	{#if signedIn === null}
		<div
			class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
			role="status"
			aria-live="polite"
		>
			<p class="text-sm font-medium text-slate-700">Memuat data kontribusi...</p>
			<div class="mt-4 space-y-3" aria-hidden="true">
				<div class="h-4 w-1/3 animate-pulse rounded bg-slate-100"></div>
				<div class="h-10 w-full animate-pulse rounded-lg bg-slate-100"></div>
				<div class="h-24 w-full animate-pulse rounded-xl bg-slate-100"></div>
			</div>
		</div>
	{:else if !signedIn}
		<div class="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
			<div
				class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-600"
				aria-hidden="true"
			>
				<PenLine size={24} />
			</div>
			<h2 class="mb-1.5 text-base font-bold text-slate-800">Masuk untuk berkontribusi</h2>
			<p class="mx-auto mb-5 max-w-md text-sm text-slate-500">
				Setelah masuk, kamu bisa mengirim soal, menulis artikel, dan memantau status kirimanmu.
			</p>
			<a
				href={resolve(ROUTES.login)}
				class="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-primary-700 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none active:bg-primary-800"
			>
				Masuk
			</a>
		</div>
	{:else}
		<div class="mb-5 flex items-start gap-2 sm:gap-3">
			<div class="min-w-0 flex-1 [&>div]:mb-0">
				{#key activeTab}
					<FilterBar
						searchPlaceholder={tabMeta[activeTab].placeholder}
						filterLabel="Status"
						{filterOptions}
						bind:selectedFilter={statusFilter}
						{sortOptions}
						bind:selectedSort
						bind:searchQuery={query}
						bind:isSortDropdownOpen
						onFilterChange={handleFilterChange}
						onReset={resetFilters}
						showActiveFilters={false}
					/>
				{/key}
			</div>
			<button
				type="button"
				onclick={() => (composerOpen = true)}
				class="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary-600 px-3 text-[13px] font-semibold text-white shadow-sm transition hover:bg-primary-700 sm:px-4"
			>
				<Plus size={17} /><span class="hidden sm:inline">Buat kontribusi</span><span
					class="sm:hidden">Buat</span
				>
			</button>
		</div>

		{#if !canContribute && signedIn}
			<div class="mb-5">
				<EmptyState
					icon={PenLine}
					title="Khusus Kontributor"
					description="Menulis dibuka untuk peran Kontributor ke atas. Hubungi admin untuk upgrade."
				/>
			</div>
		{/if}

		<section
			aria-label="Daftar kontribusi"
			class="overflow-hidden rounded-2xl border border-slate-200 bg-white/90 shadow-sm backdrop-blur-sm"
		>
			<div class="flex flex-col border-b border-slate-100 px-3 pt-3 sm:px-4">
				<div class="mb-2 flex flex-wrap items-end justify-between gap-2">
					<p class="text-base font-semibold tracking-tight text-slate-800">Tinjau kiriman</p>
					<div
						class="flex rounded-xl bg-slate-100 p-1"
						role="group"
						aria-label="Filter status antrean"
					>
						<button
							type="button"
							aria-pressed={queueFilter === 'pending'}
							onclick={() => (queueFilter = 'pending')}
							class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition {queueFilter ===
							'pending'
								? 'bg-white text-slate-800 shadow-sm'
								: 'text-slate-500 hover:text-slate-700'}"
						>
							Menunggu
							<span
								class="rounded bg-primary-50 px-1.5 py-0.5 text-[10px] font-medium text-primary-700"
								>{activePending}</span
							>
						</button>
						<button
							type="button"
							aria-pressed={queueFilter === 'all'}
							onclick={() => (queueFilter = 'all')}
							class="rounded-lg px-3 py-1.5 text-xs font-medium transition {queueFilter === 'all'
								? 'bg-white text-slate-800 shadow-sm'
								: 'text-slate-500 hover:text-slate-700'}"
						>
							Semua status
						</button>
					</div>
				</div>
				{#if actionError}
					<p class="mb-2 rounded-xl bg-red-50 px-4 py-2.5 text-xs text-red-700" role="alert">
						Gagal menyimpan keputusan: {actionError}
					</p>
				{/if}
				<div class="flex gap-0.5 overflow-x-auto" role="tablist" aria-label="Jenis kontribusi">
					<button
						type="button"
						role="tab"
						aria-selected={activeTab === 'soal'}
						onclick={() => (activeTab = 'soal')}
						class="inline-flex shrink-0 items-center gap-1.5 rounded-t-lg border-b-2 px-2.5 py-2.5 text-[11px] font-semibold transition sm:gap-2 sm:px-3 sm:text-[13px] {activeTab ===
						'soal'
							? 'border-primary-600 text-slate-800'
							: 'border-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-700'}"
					>
						<CircleHelp size={14} class="size-3.5 shrink-0 sm:size-4" aria-hidden="true" />Bank soal
						<span
							class="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500"
							>{bankVisible.length}</span
						>
					</button>
					<button
						type="button"
						role="tab"
						aria-selected={activeTab === 'article'}
						onclick={() => (activeTab = 'article')}
						class="inline-flex shrink-0 items-center gap-1.5 rounded-t-lg border-b-2 px-2.5 py-2.5 text-[11px] font-semibold transition sm:gap-2 sm:px-3 sm:text-[13px] {activeTab ===
						'article'
							? 'border-primary-600 text-slate-800'
							: 'border-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-700'}"
					>
						<FileText size={14} class="size-3.5 shrink-0 sm:size-4" aria-hidden="true" />Article
						<span
							class="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500"
							>{myArticles.length}</span
						>
					</button>
					<button
						type="button"
						role="tab"
						aria-selected={activeTab === 'materi'}
						onclick={() => (activeTab = 'materi')}
						class="inline-flex shrink-0 items-center gap-1.5 rounded-t-lg border-b-2 px-2.5 py-2.5 text-[11px] font-semibold transition sm:gap-2 sm:px-3 sm:text-[13px] {activeTab ===
						'materi'
							? 'border-primary-600 text-slate-800'
							: 'border-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-700'}"
					>
						<Layers size={14} class="size-3.5 shrink-0 sm:size-4" aria-hidden="true" />Materi
						<span
							class="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500"
							>{myMateri.length}</span
						>
					</button>
				</div>
			</div>

			<div class="p-3 sm:p-4">
				{#if activeTab === 'soal'}
					{#if loadError}
						<EmptyState icon={BookOpen} title="Bank Tidak Dapat Dimuat" description={loadError} />
					{:else if bankVisible.length === 0}
						<p
							class="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-6 text-center text-xs text-slate-500"
						>
							Belum ada kiriman yang direview.
						</p>
					{:else}
						<div class="flex flex-col gap-3">
							{#each bankVisible as question (question.id)}
								<article
									class="rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-sm transition hover:border-primary-200 sm:px-4"
								>
									<div class="flex items-start gap-3">
										<div
											class="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-[11px] font-bold text-primary-700"
											aria-hidden="true"
										>
											{initials(question.authorName)}
										</div>
										<div class="min-w-0 flex-1">
											<div class="flex flex-wrap items-center justify-between gap-2">
												<p class="text-[11px] font-medium text-slate-500">
													{question.subject} <span aria-hidden="true">·</span> Bank soal
												</p>
												<span
													class="rounded-full px-2 py-0.5 text-[10px] font-semibold {statusClass(
														question.status as MyContribution['status']
													)}"
												>
													{bankStatusLabel(question.status)}
												</span>
											</div>
											<h3 class="mt-1 text-sm leading-snug font-semibold text-slate-800">
												{question.text}
											</h3>
											<p class="mt-1 text-[11px] text-slate-500">
												oleh <span class="font-medium text-slate-600">{question.authorName}</span
												><span aria-hidden="true"> · </span>{timeAgo(question.createdAt)}
											</p>
											<button
												type="button"
												onclick={() => (detail = { kind: 'soal', id: question.id })}
												class="mt-2 text-[11px] font-semibold text-primary-600 transition hover:text-primary-700 focus:underline focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
											>
												Lihat kiriman
											</button>
										</div>
									</div>
								</article>
							{/each}
						</div>
					{/if}
				{:else if activeTab === 'article'}
					{#if myArticles.length === 0}
						<p
							class="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-6 text-center text-xs text-slate-500"
						>
							Belum ada artikel yang perlu direview.
						</p>
					{:else}
						<div class="flex flex-col gap-3">
							{#each myArticles as item (item.id)}
								<article
									class="rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-sm transition hover:border-primary-200 sm:px-4"
								>
									<div class="flex items-start gap-3">
										<div
											class="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-[11px] font-bold text-primary-700"
											aria-hidden="true"
										>
											{initials(displayName)}
										</div>
										<div class="min-w-0 flex-1">
											<div class="flex flex-wrap items-center justify-between gap-2">
												<p class="text-[11px] font-medium text-slate-500">
													{item.subject} <span aria-hidden="true">·</span> Article
												</p>
												<span
													class="rounded-full px-2 py-0.5 text-[10px] font-semibold {statusClass(
														item.status
													)}"
												>
													{statusLabel(item.status)}
												</span>
											</div>
											<h3 class="mt-1 text-sm leading-snug font-semibold text-slate-800">
												{item.title}
											</h3>
											<p class="mt-1 text-[11px] text-slate-500">
												oleh <span class="font-medium text-slate-600">{displayName}</span><span
													aria-hidden="true"
												>
													·
												</span>{timeAgo(item.updatedAt)}
											</p>
											<button
												type="button"
												onclick={() => (detail = { kind: 'tulisan', id: item.id })}
												class="mt-2 text-[11px] font-semibold text-primary-600 transition hover:text-primary-700 focus:underline focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
											>
												Lihat kiriman
											</button>
											{#if isModerator && item.status === 'direview'}
												<div class="mt-3 flex justify-end border-t border-slate-100 pt-3">
													<div class="flex items-center justify-end gap-2">
														<button
															type="button"
															aria-expanded={expandedId === item.id}
															onclick={() => (expandedId = expandedId === item.id ? null : item.id)}
															class="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-primary-200 hover:bg-primary-50/50 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
														>
															Tindakan
															<ChevronRight
																size={13}
																aria-hidden="true"
																class="transition-transform duration-300 {expandedId === item.id
																	? 'rotate-180'
																	: ''}"
															/>
														</button>
														<div
															aria-hidden={expandedId !== item.id}
															class="flex shrink-0 items-center gap-1.5 overflow-hidden transition-[max-width,opacity,translate] duration-300 ease-out {expandedId ===
															item.id
																? 'max-w-80 translate-x-0 opacity-100'
																: 'max-w-0 translate-x-2 opacity-0'}"
														>
															<button
																type="button"
																disabled={actingId !== null}
																tabindex={expandedId === item.id ? 0 : -1}
																onclick={() => moderate(item.id, 'revisi')}
																class="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
															>
																Minta revisi
															</button>
															<button
																type="button"
																disabled={actingId !== null}
																tabindex={expandedId === item.id ? 0 : -1}
																onclick={() => moderate(item.id, 'ditolak')}
																class="shrink-0 rounded-lg border border-red-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-red-600 transition hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
															>
																Tolak
															</button>
															<button
																type="button"
																disabled={actingId !== null}
																tabindex={expandedId === item.id ? 0 : -1}
																onclick={() => moderate(item.id, 'diverifikasi')}
																class="shrink-0 rounded-lg bg-primary-600 px-2.5 py-2 text-[11px] font-semibold text-white transition hover:bg-primary-700 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
															>
																{actingId === item.id ? 'Menyimpan...' : 'Setujui'}
															</button>
														</div>
													</div>
												</div>
											{/if}
										</div>
									</div>
								</article>
							{/each}
						</div>
					{/if}
				{:else if activeTab === 'materi'}
					{#if myMateri.length === 0}
						<p
							class="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-6 text-center text-xs text-slate-500"
						>
							Belum ada materi yang perlu direview.
						</p>
					{:else}
						<div class="flex flex-col gap-3">
							{#each myMateri as item (item.id)}
								<article
									class="rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-sm transition hover:border-primary-200 sm:px-4"
								>
									<div class="flex items-start gap-3">
										<div
											class="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-[11px] font-bold text-primary-700"
											aria-hidden="true"
										>
											{initials(displayName)}
										</div>
										<div class="min-w-0 flex-1">
											<div class="flex flex-wrap items-center justify-between gap-2">
												<p class="text-[11px] font-medium text-slate-500">
													{item.subject} <span aria-hidden="true">·</span> Materi
												</p>
												<span
													class="rounded-full px-2 py-0.5 text-[10px] font-semibold {statusClass(
														item.status
													)}"
												>
													{statusLabel(item.status)}
												</span>
											</div>
											<h3 class="mt-1 text-sm leading-snug font-semibold text-slate-800">
												{item.title}
											</h3>
											<p class="mt-1 text-[11px] text-slate-500">
												oleh <span class="font-medium text-slate-600">{displayName}</span><span
													aria-hidden="true"
												>
													·
												</span>{timeAgo(item.updatedAt)}
											</p>
											<button
												type="button"
												onclick={() => (detail = { kind: 'tulisan', id: item.id })}
												class="mt-2 text-[11px] font-semibold text-primary-600 transition hover:text-primary-700 focus:underline focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
											>
												Lihat kiriman
											</button>
											{#if isModerator && item.status === 'direview'}
												<div class="mt-3 flex justify-end border-t border-slate-100 pt-3">
													<div class="flex items-center justify-end gap-2">
														<button
															type="button"
															aria-expanded={expandedId === item.id}
															onclick={() => (expandedId = expandedId === item.id ? null : item.id)}
															class="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-primary-200 hover:bg-primary-50/50 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
														>
															Tindakan
															<ChevronRight
																size={13}
																aria-hidden="true"
																class="transition-transform duration-300 {expandedId === item.id
																	? 'rotate-180'
																	: ''}"
															/>
														</button>
														<div
															aria-hidden={expandedId !== item.id}
															class="flex shrink-0 items-center gap-1.5 overflow-hidden transition-[max-width,opacity,translate] duration-300 ease-out {expandedId ===
															item.id
																? 'max-w-80 translate-x-0 opacity-100'
																: 'max-w-0 translate-x-2 opacity-0'}"
														>
															<button
																type="button"
																disabled={actingId !== null}
																tabindex={expandedId === item.id ? 0 : -1}
																onclick={() => moderate(item.id, 'revisi')}
																class="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
															>
																Minta revisi
															</button>
															<button
																type="button"
																disabled={actingId !== null}
																tabindex={expandedId === item.id ? 0 : -1}
																onclick={() => moderate(item.id, 'ditolak')}
																class="shrink-0 rounded-lg border border-red-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-red-600 transition hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
															>
																Tolak
															</button>
															<button
																type="button"
																disabled={actingId !== null}
																tabindex={expandedId === item.id ? 0 : -1}
																onclick={() => moderate(item.id, 'diverifikasi')}
																class="shrink-0 rounded-lg bg-primary-600 px-2.5 py-2 text-[11px] font-semibold text-white transition hover:bg-primary-700 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
															>
																{actingId === item.id ? 'Menyimpan...' : 'Setujui'}
															</button>
														</div>
													</div>
												</div>
											{/if}
										</div>
									</div>
								</article>
							{/each}
						</div>
					{/if}
				{/if}
			</div>
		</section>
	{/if}
</div>

{#if detail}
	{@const detailSoal =
		detail?.kind === 'soal' ? (questions.find((q) => q.id === detail?.id) ?? null) : null}
	{@const detailTulisan =
		detail?.kind === 'tulisan' ? (mine.find((i) => i.id === detail?.id) ?? null) : null}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4 backdrop-blur-sm"
		role="presentation"
		onclick={(event) => {
			if (event.target === event.currentTarget) detail = null;
		}}
	>
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="submission-detail-title"
			class="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/80 bg-white p-5 shadow-2xl sm:p-7"
		>
			{#if detailSoal}
				<div class="flex items-start justify-between gap-4">
					<div>
						<p class="text-xs font-medium text-slate-500">
							{detailSoal.subject} <span aria-hidden="true">·</span> Bank soal
						</p>
						<h2 id="submission-detail-title" class="mt-2 text-xl font-bold text-slate-800">
							<InlineMath text={detailSoal.text} />
						</h2>
					</div>
					<div class="flex shrink-0 items-center gap-2">
						<span
							class="rounded-full px-2.5 py-1 text-[10px] font-semibold {statusClass(
								detailSoal.status as MyContribution['status']
							)}"
						>
							{bankStatusLabel(detailSoal.status)}
						</span>
						<button
							type="button"
							aria-label="Tutup detail kiriman"
							onclick={() => (detail = null)}
							class="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
						>
							<X size={17} />
						</button>
					</div>
				</div>
				<div class="mt-5 flex items-center gap-3 border-b border-slate-100 pb-4">
					<div
						class="flex size-10 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary-700"
						aria-hidden="true"
					>
						{initials(detailSoal.authorName)}
					</div>
					<div>
						<p class="text-sm font-semibold text-slate-600">{detailSoal.authorName}</p>
						<p class="mt-0.5 text-xs text-slate-500">{timeAgo(detailSoal.createdAt)}</p>
					</div>
				</div>
				{#if detailSoal.stimulus && typeof detailSoal.stimulus === 'object'}
					<div class="mt-4 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
						<ContentBody body={detailSoal.stimulus} editorSchemaVersion={1} />
					</div>
				{/if}
				<ol class="mt-4 flex list-none flex-col gap-2">
					{#each detailSoal.options as option, i (i)}
						<li class="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700">
							<span
								class="mr-2 inline-flex size-5 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-500"
								>{String.fromCharCode(65 + i)}</span
							>
							<InlineMath text={option} />
							{#if detailSoal.optionExplanations[i]}
								<p class="mt-1 pl-7 text-xs leading-5 text-slate-500">
									<InlineMath text={detailSoal.optionExplanations[i]} />
								</p>
							{/if}
						</li>
					{/each}
				</ol>
				<div class="flex flex-wrap gap-2 py-5">
					{#if detailSoal.topic}
						<span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500"
							>{detailSoal.topic}</span
						>
					{/if}
					<span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500"
						>{detailSoal.difficulty}</span
					>
					<span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500"
						>{detailSoal.options.length} pilihan</span
					>
				</div>
			{:else if detailTulisan}
				<div class="flex items-start justify-between gap-4">
					<div>
						<p class="text-xs font-medium text-slate-500">
							{detailTulisan.subject} <span aria-hidden="true">·</span>
							{detailTulisan.type === 'learning' ? 'Materi' : 'Article'}
						</p>
						<h2 id="submission-detail-title" class="mt-2 text-xl font-bold text-slate-800">
							{detailTulisan.title}
						</h2>
					</div>
					<div class="flex shrink-0 items-center gap-2">
						<span
							class="rounded-full px-2.5 py-1 text-[10px] font-semibold {statusClass(
								detailTulisan.status
							)}"
						>
							{statusLabel(detailTulisan.status)}
						</span>
						<button
							type="button"
							aria-label="Tutup detail kiriman"
							onclick={() => (detail = null)}
							class="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
						>
							<X size={17} />
						</button>
					</div>
				</div>
				<div class="mt-5 flex items-center gap-3 border-b border-slate-100 pb-4">
					<div
						class="flex size-10 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary-700"
						aria-hidden="true"
					>
						{initials(displayName)}
					</div>
					<div>
						<p class="text-sm font-semibold text-slate-600">{displayName}</p>
						<p class="mt-0.5 text-xs text-slate-500">{timeAgo(detailTulisan.updatedAt)}</p>
					</div>
				</div>
				{#if detailTulisan.tags.length > 0}
					<p class="py-5 text-sm leading-7 text-slate-500">{detailTulisan.tags.join(' · ')}</p>
				{/if}
				<div
					class="max-h-64 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"
					aria-live="polite"
				>
					{#if detailBodyLoading}
						<p class="py-4 text-center text-sm text-slate-500">Memuat isi...</p>
					{:else if detailBodyError}
						<p class="py-4 text-center text-sm text-red-600" role="alert">{detailBodyError}</p>
					{:else if detailBody}
						<ContentBody body={detailBody.body} editorSchemaVersion={detailBody.schema} />
					{:else}
						<p class="py-4 text-center text-sm text-slate-500">Isi kosong.</p>
					{/if}
				</div>
				{#if reviewNotesError}
					<p class="mt-2 text-xs text-red-600" role="alert">{reviewNotesError}</p>
				{:else if reviewNotes.length > 0}
					<div class="mt-3 flex flex-col gap-2">
						{#each reviewNotes as note (note.id)}
							<div class="rounded-xl border border-amber-100 bg-amber-50/60 px-3 py-2.5">
								<p class="text-[11px] font-semibold text-amber-800">
									{note.reviewerName} · {note.decision === 'revisi'
										? 'minta revisi'
										: note.decision === 'ditolak'
											? 'menolak'
											: note.decision} · {timeAgo(note.createdAt)}
								</p>
								{#if note.quote}
									<blockquote
										class="mt-1 border-l-2 border-amber-300 pl-2 text-xs text-slate-600 italic"
									>
										“{note.quote}”
									</blockquote>
								{/if}
								{#if note.message}
									<p class="mt-1 text-xs leading-5 text-slate-700">{note.message}</p>
								{/if}
							</div>
						{/each}
					</div>
				{/if}
				<div class="mt-1 flex flex-wrap items-center justify-between gap-2">
					<div class="flex flex-wrap items-center gap-3">
						<a
							href={resolve('/contribute/[id]', { id: detailTulisan.id })}
							class="text-[11px] font-semibold text-primary-600 transition hover:text-primary-700 focus:underline focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
						>
							Lanjut edit
						</a>
						{#if detailTulisan.status === 'draft' || detailTulisan.status === 'revisi'}
							<button
								type="button"
								disabled={actingId !== null}
								onclick={() => resubmit(detailTulisan.id)}
								class="text-[11px] font-semibold text-emerald-700 transition hover:text-emerald-800 focus:underline focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50"
							>
								{actingId === detailTulisan.id
									? 'Mengirim...'
									: detailTulisan.status === 'revisi'
										? 'Ajukan lagi'
										: 'Ajukan review'}
							</button>
						{/if}
						{#if detailTulisan.status === 'draft' || detailTulisan.status === 'revisi' || detailTulisan.status === 'ditolak'}
							<button
								type="button"
								disabled={actingId !== null}
								onclick={() => removeMine(detailTulisan.id)}
								class="text-[11px] font-semibold text-red-600 transition hover:text-red-700 focus:underline focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50"
							>
								Hapus
							</button>
						{/if}
					</div>
					{#if isModerator && detailTulisan.status === 'direview'}
						<div
							class="flex w-full flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50/60 p-3"
						>
							<label class="flex flex-col gap-1 text-xs font-medium text-slate-600">
								Kutip bagian yang dikomentari (opsional)
								<input
									type="text"
									bind:value={reviewQuote}
									maxlength={2000}
									placeholder="Salin kalimat/bagian yang bermasalah..."
									class="focus:border-primary-500 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none placeholder:text-slate-500"
								/>
							</label>
							<label class="flex flex-col gap-1 text-xs font-medium text-slate-600">
								Pesan untuk penulis (opsional)
								<textarea
									bind:value={reviewMessage}
									rows={2}
									maxlength={2000}
									placeholder="Jelaskan apa yang perlu diperbaiki..."
									class="focus:border-primary-500 w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs leading-5 text-slate-800 outline-none placeholder:text-slate-500"
								></textarea>
							</label>
						</div>
						<div class="flex items-center gap-1.5">
							<button
								type="button"
								disabled={actingId !== null}
								onclick={() => moderate(detailTulisan.id, 'revisi')}
								class="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50"
							>
								Minta revisi
							</button>
							<button
								type="button"
								disabled={actingId !== null}
								onclick={() => moderate(detailTulisan.id, 'ditolak')}
								class="rounded-lg border border-red-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-red-600 transition hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50"
							>
								Tolak
							</button>
							<button
								type="button"
								disabled={actingId !== null}
								onclick={() => moderate(detailTulisan.id, 'diverifikasi')}
								class="rounded-lg bg-primary-600 px-2.5 py-2 text-[11px] font-semibold text-white transition hover:bg-primary-700 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50"
							>
								{actingId === detailTulisan.id ? 'Menyimpan...' : 'Setujui'}
							</button>
						</div>
					{/if}
				</div>
			{/if}
		</div>
	</div>
{/if}

{#if signedIn}
	<button
		type="button"
		onclick={() => (composerOpen = true)}
		class="fixed right-4 bottom-24 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary-600 text-2xl font-bold text-white shadow-lg transition-transform hover:scale-105 sm:right-6 sm:bottom-24 md:hidden"
		aria-label="Buat kontribusi baru"
	>
		+
	</button>
{/if}

{#if composerOpen}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4 backdrop-blur-sm"
		role="presentation"
		onclick={(event) => {
			if (event.target === event.currentTarget) composerOpen = false;
		}}
	>
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="composer-title"
			class="w-full max-w-md rounded-2xl border border-white/70 bg-white p-5 shadow-xl sm:p-6"
		>
			<div class="mb-5 flex items-start justify-between">
				<div>
					<span
						class="mb-2 inline-flex size-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600"
					>
						<PenLine size={18} />
					</span>
					<h2 id="composer-title" class="text-lg font-semibold text-slate-800">Mulai kontribusi</h2>
					<p class="mt-1 text-sm text-slate-500">Pilih yang ingin kamu bagikan ke komunitas.</p>
				</div>
				<button
					type="button"
					aria-label="Tutup"
					onclick={() => (composerOpen = false)}
					class="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
				>
					<X size={18} />
				</button>
			</div>
			<div class="space-y-2">
				<button
					type="button"
					onclick={() => {
						composerOpen = false;
						goto(resolve('/contribute/soal'));
					}}
					class="group flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-primary-200 hover:bg-primary-50/50"
				>
					<span
						class="flex size-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600"
					>
						<CircleHelp size={18} />
					</span>
					<span class="flex-1">
						<span class="block text-sm font-semibold text-slate-800">Buat soal</span>
						<span class="block text-xs text-slate-500">Stimulus, 5 opsi, kunci, dan pembahasan</span
						>
					</span>
					<span class="text-slate-500 transition group-hover:translate-x-0.5">→</span>
				</button>
				<button
					type="button"
					onclick={() => openComposer()}
					class="group flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-primary-200 hover:bg-primary-50/50"
				>
					<span
						class="flex size-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600"
					>
						<FileText size={18} />
					</span>
					<span class="flex-1">
						<span class="block text-sm font-semibold text-slate-800">Buat articles</span>
						<span class="block text-xs text-slate-500">Tulis artikel untuk komunitas</span>
					</span>
					<span class="text-slate-500 transition group-hover:translate-x-0.5">→</span>
				</button>
				<div
					aria-disabled="true"
					class="flex w-full cursor-not-allowed items-center gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-3 text-left opacity-70"
				>
					<span
						class="flex size-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500"
					>
						<Layers size={18} />
					</span>
					<span class="flex-1">
						<span class="block text-sm font-semibold text-slate-700">Buat materi</span>
						<span class="block text-xs text-slate-500">Segera via Naskah (aplikasi pendamping)</span
						>
					</span>
				</div>
			</div>
		</div>
	</div>
{/if}
