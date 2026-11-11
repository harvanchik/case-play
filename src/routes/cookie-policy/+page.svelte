<script lang="ts">
	import PublicSiteFooter from '$lib/components/PublicSiteFooter.svelte';
	import PublicSiteNav from '$lib/components/PublicSiteNav.svelte';
</script>

<svelte:head>
	<title>Cookie Policy | CasePlay.org</title>
	<meta name="description" content="How CasePlay.org uses cookies, browser storage, and advertising technology." />
	<meta property="og:title" content="Cookie Policy | CasePlay.org" />
	<meta property="og:description" content="How CasePlay.org uses cookies, local storage, advertising technology, and analytics." />
	<meta property="og:type" content="website" />
</svelte:head>

<main class="min-h-screen bg-stone-100 px-4 py-10 text-stone-800">
	<div class="-mx-4 -mt-10 mb-8"><PublicSiteNav /></div>
	<article class="mx-auto max-w-3xl border-2 border-stone-900 bg-white p-6 sm:p-10">
		<a href="/" class="font-semibold underline">&larr; CasePlay.org</a>
		<h1 class="mt-5 text-3xl font-bold">Cookie Policy</h1>
		<p class="mt-2 text-sm text-stone-500">Last updated November 11, 2026</p>

		<h2 class="mt-7 text-xl font-bold">Essential storage</h2>
		<p class="mt-2 leading-7">
			CasePlay.org uses local storage to remember your privacy choice, play-builder creator access, unsaved play-builder drafts, and tool preferences.
			Session storage supports short-lived editing messages, and a protected session cookie is used for authorized administrators. These support
			requested features, security, and site operation. Creator access is an editing credential stored only in your browser; do not copy it into
			messages or share access to your browser profile.
		</p>
		<p class="mt-2 leading-7">
			Consent choices expire after one year. Drafts, creator access, and preferences remain until the related play is restored, the app removes them,
			or you clear site data. Short-lived editing messages last for the browser session. The administrative session cookie and the optional CasePlay
			account session cookie are HTTP-only, Secure in production, SameSite=Lax, and expire after 30 days. The account session cookie identifies your
			signed-in CasePlay session; it does not contain your provider password or OAuth tokens.
		</p>

		<h2 class="mt-7 text-xl font-bold">Referee Announcement Practice</h2>
		<p class="mt-2 leading-7">
			Referee Announcement uses IndexedDB, with local storage as a fallback, to remember practiced outcomes for the requested practice feature.
			Only the latest 1,000 variants are retained; older browser and account history is automatically removed. Signed-in practice history can be restored from your account.
		</p>
		<h2 class="mt-7 text-xl font-bold">Advertising choices</h2>
		<p class="mt-2 leading-7">
			Choosing <strong>Accept All Cookies</strong> permits Google AdSense to request personalized ads and use optional advertising storage where
			allowed. Choosing <strong>Essential Cookies Only</strong> tells AdSense to disable personalization; ads may still appear as non-personalized or limited
			ads. For U.S. state privacy opt-outs and supported Global Privacy Control signals, CasePlay.org also requests Google's restricted data processing
			mode. Google Privacy &amp; Messaging is a Google-certified consent management platform that presents and records the additional choices required in
			the EEA, UK, Switzerland, supported U.S. states, and other supported regions. Its regional consent signals take precedence over less restrictive site
			settings.
		</p>
		<p class="mt-2 leading-7">
			Privacy-restricted advertising still processes technical information needed to deliver an ad, such as an IP address, and Google’s ad code may be
			cached by the browser. If programmatic limited ads are enabled, Google may use narrowly limited storage for invalid-traffic detection where it
			determines consent is not required. These uses do not enable personalized advertising. Learn more from
			<a class="font-semibold underline" href="https://policies.google.com/technologies/ads" rel="noreferrer" target="_blank"
				>Google advertising technologies</a
			>
			and
			<a class="font-semibold underline" href="https://support.google.com/adsense/answer/14210870" rel="noreferrer" target="_blank"
				>Google’s limited ads documentation</a
			>.
		</p>

		<h2 class="mt-7 text-xl font-bold">Cookie-less analytics</h2>
		<p class="mt-2 leading-7">
			CasePlay.org uses Vercel Web Analytics for anonymous, aggregate site measurement. Our site analytics are completely cookie-less and do not store
			or read any data on your device.
		</p>

		<h2 class="mt-7 text-xl font-bold">Change your choice</h2>
		<p class="mt-2 leading-7">
			Use <strong>Your Privacy Choices</strong> in the footer to change your advertising choice at any time. In regions handled by Google Privacy &amp;
			Messaging, this opens Google’s certified consent controls. Global Privacy Control is treated as an advertising-personalization, sale, sharing, and
			targeted-advertising opt-out. You can also clear existing site data in your browser.
		</p>
	</article>
	<PublicSiteFooter />
</main>
