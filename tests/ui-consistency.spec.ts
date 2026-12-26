import { test, expect, type Locator } from '@playwright/test';

async function expectMinHitArea(locator: Locator) {
	await expect(locator).toBeVisible();
	const box = await locator.boundingBox();
	expect(box).not.toBeNull();
	expect(box!.width).toBeGreaterThanOrEqual(44);
	expect(box!.height).toBeGreaterThanOrEqual(44);
}

test('primary-600 is the AA blue', async ({ page }) => {
	await page.goto('/');
	const value = await page.evaluate(() =>
		getComputedStyle(document.documentElement).getPropertyValue('--color-primary-600').trim()
	);
	expect(value.toLowerCase()).toBe('#1a72c4');
});

test('enabled buttons show a pointer cursor', async ({ page }) => {
	await page.goto('/login');
	await expect(page.getByRole('button', { name: 'Daftar', exact: true }).first()).toHaveCSS(
		'cursor',
		'pointer'
	);
});

test.describe('mobile hit areas', () => {
	test.use({ viewport: { width: 390, height: 844 } });

	test('FilterBar and EmptyState controls meet the 44px hit area', async ({ page }) => {
		await page.goto('/practice', { waitUntil: 'networkidle' });
		await expectMinHitArea(page.getByRole('button', { name: 'Semua', exact: true }));
		await expectMinHitArea(page.getByRole('button', { name: 'Terbaru' }).first());
		const search = page.getByRole('textbox', { name: /Cari paket latihan/ });
		await expectMinHitArea(search);
		await search.fill('kuadrat');
		await expectMinHitArea(page.getByRole('button', { name: 'Hapus pencarian' }));
		await search.fill('zzzz-tidak-ada');
		await expectMinHitArea(page.getByRole('button', { name: 'Reset Filter' }));
	});
});

test('collection pages expose a title and one h1', async ({ page }) => {
	for (const [path, title, heading] of [
		['/practice', 'Latihan · Arcivis', 'Latihan'],
		['/learning', 'Materi · Arcivis', 'Materi'],
		['/articles', 'Artikel · Arcivis', 'Artikel']
	] as const) {
		await page.goto(path);
		await expect(page).toHaveTitle(title);
		await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
		await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
	}
});

test('learning and articles render content without JavaScript', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.goto('/learning');
	expect(await page.locator('a[href*="/learning/"]').count()).toBeGreaterThan(0);
	await page.goto('/articles');
	expect(await page.locator('a[href*="/articles/"]').count()).toBeGreaterThan(0);
	await context.close();
});

test('collection bookmark buttons keep the original icon with a 44px hit area', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/learning', { waitUntil: 'networkidle' });
	const button = page.getByRole('button', { name: /bookmark/i }).first();
	await expect(button).toBeVisible();
	await expect(button).toHaveCSS('padding', '6px');
	const hitArea = await button.evaluate((el) => {
		const box = el.getBoundingClientRect();
		const before = getComputedStyle(el, '::before');
		return {
			width: box.width - parseFloat(before.right) * 2,
			height: box.height - parseFloat(before.top) * 2
		};
	});
	expect(hitArea.width).toBeGreaterThanOrEqual(44);
	expect(hitArea.height).toBeGreaterThanOrEqual(44);
});

test('home exposes a title and one h1 without emoji', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveTitle('Beranda · Arcivis');
	await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
	await expect(page.getByRole('heading', { level: 1 })).not.toContainText('👋');
});

test('home carousel pauses and supports keyboard activation', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	const banner = page.locator('[aria-live="polite"]').first();
	await page.getByRole('button', { name: 'Jeda banner' }).click();
	await expect(page.getByRole('button', { name: 'Lanjutkan banner' })).toBeVisible();
	await page.waitForTimeout(500);
	const paused = await banner.textContent();
	await page.waitForTimeout(4300);
	expect(await banner.textContent()).toBe(paused);
	await page.getByRole('button', { name: 'Lanjutkan banner' }).focus();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('button', { name: 'Jeda banner' })).toBeVisible();
});

test('home carousel stays still under reduced motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/', { waitUntil: 'networkidle' });
	const banner = page.locator('[aria-live="polite"]').first();
	const before = await banner.textContent();
	await expect(page.getByRole('button', { name: 'Lanjutkan banner' })).toBeVisible();
	await page.waitForTimeout(4300);
	expect(await banner.textContent()).toBe(before);
});

test('home controls meet the 44px hit area on mobile', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/', { waitUntil: 'networkidle' });
	await expectMinHitArea(page.getByRole('button', { name: /^Pilih banner / }).first());
	await expectMinHitArea(page.getByRole('button', { name: 'Banner sebelumnya' }));
	await expectMinHitArea(page.getByRole('button', { name: 'Bulan sebelumnya' }));
	await expectMinHitArea(page.getByRole('link', { name: 'Masuk sekarang' }));
	await expectMinHitArea(page.getByRole('link', { name: 'Lihat semua materi' }));
	await expectMinHitArea(page.getByRole('link', { name: 'Lihat semua latihan soal' }));
});

test('contribute guest state is actionable and hides the add button', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/contribute');
	await expect(page).toHaveTitle('Kontribusi · Arcivis');
	await expect(page.getByRole('heading', { level: 1, name: 'Kontribusi' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Masuk untuk berkontribusi' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Masuk', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Buat kontribusi baru' })).toHaveCount(0);
});

test('settings guest state hides account actions', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/settings');
	await expect(page).toHaveTitle('Pengaturan · Arcivis');
	await expect(page.getByRole('heading', { level: 1, name: 'Pengaturan' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Keluar' })).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Ganti Kata Sandi' })).toHaveCount(0);
	await expect(page.getByRole('link', { name: 'Masuk', exact: true })).toBeVisible();
});

test('settings switches meet the 44px hit area on mobile', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/settings');
	await expectMinHitArea(page.getByRole('switch', { name: 'Aktifkan mode gelap' }));
	await expectMinHitArea(page.getByRole('switch', { name: 'Aktifkan pengingat belajar harian' }));
});

test('profile guest state asks the visitor to sign in', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/profile');
	await expect(page).toHaveTitle('Profil · Arcivis');
	await expect(page.getByRole('heading', { level: 1, name: 'Profil' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Masuk untuk melihat profilmu' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Masuk', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Bacaan' })).toHaveCount(0);
});

test('quiz generator summary shows the default topic', async ({ page }) => {
	await page.goto('/practice/quiz-generator');
	await expect(page).toHaveTitle('Latihan Acak · Arcivis');
	await expect(page.getByRole('heading', { level: 1, name: 'Latihan Acak' })).toBeVisible();
	await expect(page.getByText('Semua Topik', { exact: true })).toHaveCount(2);
});

test('quiz generator controls meet the 44px hit area on mobile', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/practice/quiz-generator');
	await expectMinHitArea(page.getByRole('link', { name: /Kembali ke Practice/ }));
	await expectMinHitArea(page.getByRole('button', { name: 'B.Indonesia', exact: true }));
	await expectMinHitArea(page.getByRole('button', { name: 'Semua Topik', exact: true }));
	await expectMinHitArea(page.getByRole('button', { name: '5', exact: true }));
});

test('login and statistics controls meet the 44px hit area', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/login');
	await expect(page).toHaveTitle('Masuk · Arcivis');
	await expectMinHitArea(page.getByRole('button', { name: 'Masuk', exact: true }).first());
	await expectMinHitArea(page.getByRole('button', { name: 'Daftar', exact: true }).first());
	await expectMinHitArea(page.getByRole('textbox', { name: 'Email' }));
	await expectMinHitArea(page.getByRole('button', { name: 'Lupa kata sandi?' }));

	await page.goto('/statistics');
	await expect(page).toHaveTitle('Statistik · Arcivis');
	await expectMinHitArea(page.getByRole('link', { name: 'Masuk', exact: true }));
	await expect(page.getByText('Lihat rincian')).toHaveCount(0);
});

test('detail routes keep a fallback title and dynamic titles from list pages', async ({ page }) => {
	for (const [path, fallback] of [
		['/learning/tidak-ada', 'Materi · Arcivis'],
		['/articles/tidak-ada', 'Artikel · Arcivis'],
		['/practice/tidak-ada', 'Latihan · Arcivis']
	] as const) {
		await page.goto(path);
		await expect(page).toHaveTitle(fallback);
	}

	for (const [list, prefix] of [
		['/learning', '/learning/'],
		['/articles', '/articles/'],
		['/practice', '/practice/']
	] as const) {
		await page.goto(list);
		const href = await page
			.locator(`a[href*="${prefix}"]:not([href$="quiz-generator"])`)
			.first()
			.getAttribute('href');
		expect(href).toBeTruthy();
		await page.goto(href!);
		await expect(page).toHaveTitle(/ · Arcivis$/);
	}
});

test('reset password route has a title', async ({ page }) => {
	await page.goto('/login/reset');
	await expect(page).toHaveTitle('Atur Ulang Kata Sandi · Arcivis');
});

test('main routes do not overflow at 320px', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 844 });
	for (const path of [
		'/',
		'/practice',
		'/learning',
		'/articles',
		'/statistics',
		'/contribute',
		'/settings',
		'/profile',
		'/login',
		'/practice/quiz-generator'
	]) {
		await page.goto(path);
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth > window.innerWidth
		);
		expect(overflow, path).toBe(false);
	}
});
