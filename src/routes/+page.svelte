<script lang="ts">
	import { ChevronRight, Pause, Play } from '@lucide/svelte';
	import { fade } from 'svelte/transition';
	import { banners, learningPoster, practicePoster, calendar } from '#lib/mocks/home';
	import { resolve } from '$app/paths';
	import { getProfil } from '#lib/services/profile';
	import { ROUTES } from '#lib/constants/routes';
	import { getMyStatistics } from '#lib/services/attempts';
	import { supabase } from '#lib/services/supabaseClient';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const schedules = $derived(data.schedules ?? []);
	const recentLearning = $derived(data.recentLearning ?? []);
	const recentPractice = $derived(data.recentPractice ?? []);

	let userName = $state('Pejuang');
	let signedIn = $state(false);
	let homeStats: { sessions: number; accuracy: number | null; questions: number } | null =
		$state(null);

	$effect(() => {
		getProfil().then(({ data: profil, error }) => {
			if (error) console.error('Failed to load profile:', error);
			if (profil) userName = profil.nama;
		});
		getMyStatistics().then(({ data: stats, error }) => {
			if (error) console.error('Failed to load home statistics:', error);
			homeStats = stats;
		});
		supabase.auth.getSession().then(({ data: sessionData }) => {
			signedIn = !!sessionData.session;
		});
	});
	// Calendar backed by real month math; dots match schedules by full date.
	const today = new Date();
	let monthOffset = $state(0);
	let viewYear = $derived(today.getFullYear());
	let viewMonth = $derived(today.getMonth() + monthOffset);
	let viewDate = $derived(new Date(viewYear, viewMonth, 1));
	let namaBulan = $derived(
		new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(viewDate)
	);
	let namaHari = calendar.dayNames;
	let offsetAwal = $derived(viewDate.getDay());
	let jumlahHari = $derived(new Date(viewYear, viewMonth + 1, 0).getDate());
	let tanggalGrid = $derived([
		...Array(offsetAwal).fill(null),
		...Array(jumlahHari)
			.fill(0)
			.map((_, i) => i + 1)
	]);
	let tanggalPenting = $derived(
		viewDate.getFullYear() === today.getFullYear() && viewDate.getMonth() === today.getMonth()
			? today.getDate()
			: null
	);

	function isoForDay(day: number): string {
		const month = String(viewDate.getMonth() + 1).padStart(2, '0');
		return `${viewDate.getFullYear()}-${month}-${String(day).padStart(2, '0')}`;
	}

	function dotColor(iso: string): string | undefined {
		return schedules.find((j) => j.iso === iso)?.warna;
	}

	// Carousel
	let currentIndex = $state(0);

	function next() {
		currentIndex = (currentIndex + 1) % banners.length;
	}

	function prev() {
		currentIndex = (currentIndex - 1 + banners.length) % banners.length;
	}

	let isPaused = $state(false);
	let reduceMotion = $state(false);

	$effect(() => {
		const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
		const apply = () => {
			reduceMotion = mq.matches;
			if (mq.matches) isPaused = true;
		};
		apply();
		mq.addEventListener('change', apply);
		return () => mq.removeEventListener('change', apply);
	});

	$effect(() => {
		if (isPaused) return;
		const timer = setInterval(next, 4000);
		return () => clearInterval(timer);
	});
</script>

<svelte:head>
	<title>Beranda · Arcivis</title>
</svelte:head>

<div class="mb-8 flex flex-col gap-2">
	<h1 class="text-3xl leading-snug font-bold text-slate-800">
		Halo, {userName}!<br />
		Mau <span class="text-primary-600">belajar</span> apa hari ini?
	</h1>
	<p class="text-sm text-slate-500">
		Investasikan waktumu, ambil langkah pertama menuju PTN impianmu.
	</p>
</div>

<div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
	<div class="lg:col-span-2">
		<!-- Banner Carousel -->
		<div class="relative mb-10 h-48 w-full overflow-hidden rounded-2xl">
			{#key currentIndex}
				<div
					transition:fade={{ duration: reduceMotion ? 0 : 400 }}
					class="absolute inset-0 flex flex-col justify-end p-6 text-white {banners[currentIndex]
						.warna}"
					aria-live="polite"
				>
					<p class="text-xs font-medium tracking-wide uppercase opacity-80">
						{banners[currentIndex].judul}
					</p>
					<p class="text-lg font-semibold">{banners[currentIndex].keterangan}</p>
				</div>
			{/key}

			<div class="absolute bottom-1 left-1/2 z-10 flex -translate-x-1/2">
				{#each banners as banner, i (banner.judul)}
					<button
						onclick={() => (currentIndex = i)}
						type="button"
						aria-label={`Pilih banner ${banner.judul}`}
						class="flex h-11 w-11 items-center justify-center focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary-800 focus-visible:outline-none"
					>
						<span
							class="h-1.5 rounded-full transition-colors {i === currentIndex
								? 'w-4 bg-white'
								: 'w-1.5 bg-white/70'}"
						></span>
					</button>
				{/each}
			</div>

			<button
				onclick={prev}
				type="button"
				aria-label="Banner sebelumnya"
				class="absolute top-1/2 left-2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white hover:bg-black/50 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary-800 focus-visible:outline-none"
			>
				‹
			</button>

			<button
				onclick={next}
				type="button"
				aria-label="Banner berikutnya"
				class="absolute top-1/2 right-2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white hover:bg-black/50 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary-800 focus-visible:outline-none"
			>
				›
			</button>

			<button
				onclick={() => (isPaused = !isPaused)}
				type="button"
				aria-label={isPaused ? 'Lanjutkan banner' : 'Jeda banner'}
				aria-pressed={isPaused}
				class="absolute top-3 right-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/30 text-white hover:bg-black/50 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary-800 focus-visible:outline-none"
			>
				{#if isPaused}
					<Play size={16} aria-hidden="true" />
				{:else}
					<Pause size={16} aria-hidden="true" />
				{/if}
			</button>
		</div>

		<!-- Statistics — real data when signed in, sign-in prompt otherwise -->
		{#if signedIn && homeStats}
			{@const homeMetrics = [
				{ label: 'Sesi selesai', value: String(homeStats.sessions) },
				{
					label: 'Akurasi rata-rata',
					value: homeStats.accuracy === null ? '–' : `${homeStats.accuracy}%`
				},
				{ label: 'Soal dikerjakan', value: String(homeStats.questions) }
			]}
			<div class="mb-10 grid grid-cols-1 gap-4 md:grid-cols-3">
				{#each homeMetrics as metric (metric.label)}
					<div class="rounded-xl bg-white p-4 shadow-sm">
						<p class="text-2xl font-bold text-slate-800">{metric.value}</p>
						<p class="text-sm text-slate-500">{metric.label}</p>
					</div>
				{/each}
			</div>
		{:else if !signedIn}
			<div class="mb-10 rounded-xl border border-slate-200 bg-white p-4 text-center shadow-sm">
				<p class="text-sm text-slate-500">Masuk untuk melihat ringkasan belajarmu di sini.</p>
				<a
					href={resolve(ROUTES.login)}
					class="mt-2 inline-flex min-h-11 items-center justify-center px-3 text-sm font-semibold text-primary-600 hover:text-primary-700 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
				>
					Masuk sekarang
				</a>
			</div>
		{/if}

		<!-- Fresh Materials -->
		<div class="mb-10">
			<div class="mb-4 flex items-center justify-between">
				<h2 class="text-lg font-bold text-slate-800">Materi Fresh</h2>
				<a
					href={resolve('/learning')}
					class="flex h-11 w-11 items-center justify-center rounded-lg text-primary-600 hover:bg-primary-50 hover:text-primary-700 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
					aria-label="Lihat semua materi"
				>
					<ChevronRight size={20} />
				</a>
			</div>

			<div class="flex w-full max-w-full gap-3 overflow-x-auto pb-3 sm:gap-4">
				<!-- Poster (non-repeated, but data extracted) -->
				<div
					class="relative h-40 w-40 shrink-0 bg-linear-to-br {learningPoster.colorFrom} {learningPoster.colorTo} flex flex-col justify-end overflow-visible rounded-xl p-4 text-white"
				>
					<div class="absolute -top-2 -right-2 h-8 w-8 rounded-full bg-white/20 blur-sm"></div>
					<div class="absolute -bottom-1 -left-1 h-6 w-6 rounded-full bg-white/20"></div>
					<p class="relative z-10 text-xs opacity-80">{learningPoster.label}</p>
					<p class="relative z-10 leading-snug font-bold">{learningPoster.title}</p>
				</div>

				{#each recentLearning as card (card.id)}
					<div class="w-40 shrink-0 rounded-xl border-2 border-cyan-100 bg-white p-3 shadow-sm">
						<div class="mb-3 h-24 rounded-lg bg-cyan-50"></div>
						<p class="mb-0.5 text-xs text-slate-500">{card.subject}</p>
						<p class="text-sm leading-snug font-medium text-slate-800">{card.title}</p>
					</div>
				{/each}
			</div>
		</div>

		<!-- Practice Packages -->
		<div class="mb-10 lg:mb-0">
			<div class="mb-4 flex items-center justify-between">
				<h2 class="text-lg font-bold text-slate-800">Paket Latihan Soal</h2>
				<a
					href={resolve('/practice')}
					class="flex h-11 w-11 items-center justify-center rounded-lg text-primary-600 hover:bg-primary-50 hover:text-primary-700 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
					aria-label="Lihat semua latihan soal"
				>
					<ChevronRight size={20} />
				</a>
			</div>

			<div class="flex w-full max-w-full gap-3 overflow-x-auto pb-3 sm:gap-4">
				<div
					class="relative h-40 w-40 shrink-0 bg-linear-to-br {practicePoster.colorFrom} {practicePoster.colorTo} flex flex-col justify-end overflow-visible rounded-xl p-4 text-white"
				>
					<div class="absolute -top-2 -right-2 h-8 w-8 rounded-full bg-white/20 blur-sm"></div>
					<div class="absolute -bottom-1 -left-1 h-6 w-6 rounded-full bg-white/20"></div>
					<p class="relative z-10 text-xs opacity-80">{practicePoster.label}</p>
					<p class="relative z-10 leading-snug font-bold">{practicePoster.title}</p>
				</div>

				{#each recentPractice as card (card.id)}
					<div class="w-40 shrink-0 rounded-xl border-2 border-emerald-100 bg-white p-3 shadow-sm">
						<div class="mb-3 h-24 rounded-lg bg-emerald-50"></div>
						<p class="mb-0.5 text-xs text-slate-500">{card.subject}</p>
						<p class="text-sm leading-snug font-medium text-slate-800">{card.title}</p>
					</div>
				{/each}
			</div>
		</div>
	</div>

	<!-- Sidebar -->
	<div class="lg:col-span-1">
		<!-- Calendar -->
		<div class="mb-6 rounded-xl bg-white p-5 shadow-sm">
			<div class="mb-4 flex items-center justify-between">
				<p class="font-bold text-slate-800">{namaBulan}</p>
				<div class="flex gap-1">
					<button
						type="button"
						onclick={() => (monthOffset -= 1)}
						aria-label="Bulan sebelumnya"
						class="flex h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
						>‹</button
					>
					<button
						type="button"
						onclick={() => (monthOffset += 1)}
						aria-label="Bulan berikutnya"
						class="flex h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
						>›</button
					>
				</div>
			</div>

			<div class="mb-2 grid grid-cols-7 text-center text-xs text-slate-500">
				{#each namaHari as hari (hari)}
					<span>{hari}</span>
				{/each}
			</div>

			<div class="grid grid-cols-7 gap-y-2 text-center text-sm">
				{#each tanggalGrid as tgl, i (i)}
					{#if tgl === null}
						<span></span>
					{:else}
						<div class="flex flex-col items-center gap-0.5">
							<span
								class="flex h-7 w-7 items-center justify-center rounded-full {tgl === tanggalPenting
									? 'bg-primary-600 font-semibold text-white'
									: 'text-slate-700'}"
							>
								{tgl}
							</span>
							{#if dotColor(isoForDay(tgl))}
								<span class="h-1 w-1 rounded-full {dotColor(isoForDay(tgl))}"></span>
							{/if}
						</div>
					{/if}
				{/each}
			</div>
		</div>

		<!-- Important Dates -->
		<div class="rounded-xl bg-white p-5 shadow-sm">
			<p class="mb-4 font-bold text-slate-800">Jadwal Penting</p>
			<div class="flex flex-col gap-3" role="list">
				{#each schedules as j (j.id)}
					<div class="flex items-center gap-3" role="listitem">
						<span class="h-2 w-2 rounded-full {j.warna} shrink-0"></span>
						<p class="text-sm text-slate-600">{j.label}</p>
						<p class="ml-auto text-xs text-slate-500">{j.monthLabel} {j.tanggal}</p>
					</div>
				{/each}
				{#if data.scheduleError}
					<p class="text-xs text-red-600">Jadwal tidak dapat dimuat.</p>
				{/if}
			</div>
		</div>
	</div>
</div>
