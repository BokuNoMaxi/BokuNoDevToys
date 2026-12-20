<!-- SPDX-License-Identifier: AGPL-3.0-only
     Copyright (C) 2026 Markus Ketterer -->
<script lang="ts">
	import { categories } from '$lib/tools/config';
	import { t } from '$lib/i18n';

	let query = $state('');

	let filteredCategories = $derived.by(() => {
		const q = query.trim().toLowerCase();
		if (!q) return categories;
		const tools = $t('tools');
		return categories
			.map((category) => ({
				...category,
				tools: category.tools.filter((tool) => {
					const meta = tools[tool.id as keyof typeof tools];
					const haystack = `${meta?.name ?? tool.id} ${meta?.description ?? ''}`.toLowerCase();
					return haystack.includes(q);
				}),
			}))
			.filter((category) => category.tools.length > 0);
	});
</script>

<svelte:head>
	<title>BokuNoDevToys — Free Online Developer Tools</title>
	<meta name="description" content="Free browser-based developer tools: JSON formatter, regex tester, QR code generator, CSS generators, hash & password generators and many more. Everything runs client-side — no data leaves your browser." />
	<link rel="canonical" href="https://devtoys.bokunocompany.at/" />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="BokuNoDevToys" />
	<meta property="og:title" content="BokuNoDevToys — Free Online Developer Tools" />
	<meta property="og:description" content="Free browser-based developer tools. Everything runs client-side — no data leaves your browser." />
	<meta property="og:url" content="https://devtoys.bokunocompany.at/" />
	<meta name="twitter:card" content="summary" />
	<meta name="twitter:title" content="BokuNoDevToys — Free Online Developer Tools" />
	<meta name="twitter:description" content="Free browser-based developer tools. Everything runs client-side — no data leaves your browser." />
	{@html `<script type="application/ld+json">${JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'WebApplication',
		name: 'BokuNoDevToys',
		url: 'https://devtoys.bokunocompany.at/',
		applicationCategory: 'DeveloperApplication',
		operatingSystem: 'Any',
		offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
		description: 'Free browser-based developer tools. Everything runs client-side — no data leaves your browser.'
	})}</scr` + `ipt>`}
</svelte:head>

<div class="max-w-4xl mx-auto">
	<div class="mb-8">
		<h1 class="text-3xl font-bold text-slate-100">BokuNoDevToys</h1>
		<p class="mt-2 text-base text-slate-300 max-w-[70ch]">{$t('home').subtitle}</p>
	</div>

	<div class="mb-10">
		<label for="tool-search" class="sr-only">{$t('home').searchLabel}</label>
		<div class="relative">
			<svg class="w-4 h-4 text-slate-300 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z"/>
			</svg>
			<input
				id="tool-search"
				type="text"
				bind:value={query}
				placeholder={$t('home').searchPlaceholder}
				class="w-full bg-slate-900 border border-slate-700 rounded-md pl-9 pr-4 py-2.5 text-slate-200 placeholder-slate-300 focus:outline-none focus:border-violet-500 text-base"
			/>
		</div>
	</div>

	<div class="space-y-10" aria-live="polite">
		{#if filteredCategories.length === 0}
			<p class="text-base text-slate-300">{$t('home').noResults}</p>
		{/if}
		{#each filteredCategories as category}
			{@const tools = $t('tools')}
			{@const cats = $t('cats')}
			<section aria-labelledby="cat-{category.key}">
				<h2 id="cat-{category.key}" class="text-xl font-semibold text-slate-100 mb-4">{cats[category.key]}</h2>
				<ul class="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
					{#each category.tools as tool}
						{@const meta = tools[tool.id as keyof typeof tools]}
						<li>
							<a href="/tools/{tool.id}" class="text-base font-semibold text-violet-300 hover:text-violet-200 underline-offset-4 hover:underline">{meta?.name ?? tool.id}</a>
							<p class="mt-1 text-base text-slate-300">{meta?.description ?? ''}</p>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>

	<p class="mt-12 text-xs text-slate-300">{$t('home').footer}</p>
</div>
