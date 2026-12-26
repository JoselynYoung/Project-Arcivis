<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Bell, Moon, LogOut, KeyRound } from '@lucide/svelte';
	import { signOut } from '#lib/services/auth';
	import { ROUTES } from '#lib/constants/routes';
	import { supabase } from '#lib/services/supabaseClient';

	// Preference Toggles (local-only by design: dark mode is cosmetic,
	// reminders have no backend yet)
	let isDarkMode = $state(false);
	let isNotifAktif = $state(true);
	let signedIn = $state<boolean | null>(null);

	$effect(() => {
		supabase.auth.getSession().then(({ data }) => {
			signedIn = !!data.session;
		});
		const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
			signedIn = !!session;
		});
		return () => {
			listener.subscription.unsubscribe();
		};
	});

	async function logout() {
		await signOut();
		await goto(resolve('/'));
	}

	function toggleDarkMode() {
		isDarkMode = !isDarkMode;
	}

	function toggleNotif() {
		isNotifAktif = !isNotifAktif;
	}
</script>

<svelte:head>
	<title>Pengaturan · Arcivis</title>
</svelte:head>

<div class="w-full max-w-2xl">
	<div class="mb-6">
		<h1 class="text-3xl leading-snug font-bold text-slate-800">Pengaturan</h1>
		<p class="mt-1 text-sm text-slate-500">Kelola preferensi dan pengaturan akunmu.</p>
	</div>

	<!-- Preference Section -->
	<div class="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
		<h2 class="mb-4 text-sm font-semibold text-slate-500">Preferensi</h2>

		<div class="flex items-center justify-between border-b border-slate-100 py-3">
			<div class="flex items-center gap-3">
				<Moon size={18} class="text-slate-500" />
				<p class="text-sm text-slate-700">Mode Gelap</p>
			</div>
			<button
				onclick={toggleDarkMode}
				type="button"
				role="switch"
				aria-checked={isDarkMode}
				aria-label="Aktifkan mode gelap"
				class="relative inline-flex h-11 w-14 shrink-0 cursor-pointer items-center justify-center focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
			>
				<span
					class="relative h-6 w-11 rounded-full transition-colors {isDarkMode
						? 'bg-primary-600'
						: 'bg-slate-500'}"
				>
					<span
						class="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform {isDarkMode
							? 'translate-x-5'
							: 'translate-x-0'}"
					></span>
				</span>
			</button>
		</div>

		<div class="flex items-center justify-between py-3">
			<div class="flex items-center gap-3">
				<Bell size={18} class="text-slate-500" />
				<p class="text-sm text-slate-700">Pengingat Belajar Harian</p>
			</div>
			<button
				onclick={toggleNotif}
				type="button"
				role="switch"
				aria-checked={isNotifAktif}
				aria-label="Aktifkan pengingat belajar harian"
				class="relative inline-flex h-11 w-14 shrink-0 cursor-pointer items-center justify-center focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
			>
				<span
					class="relative h-6 w-11 rounded-full transition-colors {isNotifAktif
						? 'bg-primary-600'
						: 'bg-slate-500'}"
				>
					<span
						class="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform {isNotifAktif
							? 'translate-x-5'
							: 'translate-x-0'}"
					></span>
				</span>
			</button>
		</div>
	</div>

	{#if signedIn !== null}
		{#if signedIn}
			<!-- Account Section -->
			<div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
				<h2 class="mb-4 text-sm font-semibold text-slate-500">Akun</h2>

				<button
					type="button"
					onclick={() => goto(resolve('/login/reset'))}
					class="flex w-full items-center gap-3 border-b border-slate-100 py-3 text-sm text-slate-700 hover:text-primary-700 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
				>
					<KeyRound size={18} class="text-slate-500" />
					Ganti Kata Sandi
				</button>

				<button
					type="button"
					onclick={logout}
					class="flex w-full items-center gap-3 py-3 text-sm text-red-600 hover:text-red-700 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
				>
					<LogOut size={18} class="text-red-600" />
					Keluar
				</button>
			</div>
		{:else}
			<div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
				<h2 class="mb-2 text-sm font-semibold text-slate-500">Akun</h2>
				<p class="mb-4 text-sm text-slate-600">
					Masuk untuk mengubah kata sandi atau keluar dari akunmu.
				</p>
				<a
					href={resolve(ROUTES.login)}
					class="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-primary-700 focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 focus-visible:outline-none"
				>
					Masuk
				</a>
			</div>
		{/if}
	{/if}
</div>
