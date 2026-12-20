<!-- SPDX-License-Identifier: AGPL-3.0-only
     Copyright (C) 2026 Markus Ketterer -->
<script lang="ts">
	import './layout.css';
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { categories } from '$lib/tools/config';
	import { lang, t } from '$lib/i18n';
	import { favorites } from '$lib/favorites';
	import { commitHash } from '$lib/build';
	import favicon from '$lib/assets/favicon.svg';
	import logo from '$lib/assets/logo.svg';
	import CookieNotice from '$lib/components/CookieNotice.svelte';
	import { consentActions } from '$lib/consent';

	let { children } = $props();
	let sidebarOpen = $state(false);

	// Accordion state — persisted in cookie
	const COOKIE_KEY = 'sidebar_open_cats';
	const FAVORITES_KEY = '__favorites__'; // reserved key, not a real category
	function defaultOpenCats(): Set<string> {
		return new Set([...categories.map(c => c.key), FAVORITES_KEY]);
	}
	function readCookie(): Set<string> {
		if (typeof document === 'undefined') return defaultOpenCats();
		const raw = document.cookie.split('; ').find(r => r.startsWith(COOKIE_KEY + '='));
		if (!raw) return defaultOpenCats();
		try { return new Set(JSON.parse(decodeURIComponent(raw.split('=')[1]))); }
		catch { return defaultOpenCats(); }
	}
	function writeCookie(open: Set<string>) {
		const val = encodeURIComponent(JSON.stringify([...open]));
		document.cookie = `${COOKIE_KEY}=${val};path=/;max-age=31536000;SameSite=Lax`;
	}

	let openCats = $state<Set<string>>(defaultOpenCats());
	let navQuery = $state('');

	onMount(() => {
		lang.init();
		consentActions.init();
		openCats = readCookie();
		favorites.init();
	});

	function toggleCat(key: string) {
		const next = new Set(openCats);
		if (next.has(key)) next.delete(key); else next.add(key);
		openCats = next;
		writeCookie(next);
	}

	function matchesQuery(toolId: string, q: string): boolean {
		if (!q) return true;
		const tools = $t('tools');
		const meta = tools[toolId as keyof typeof tools];
		const haystack = `${meta?.name ?? toolId} ${meta?.description ?? ''}`.toLowerCase();
		return haystack.includes(q);
	}

	let filteredNavCategories = $derived.by(() => {
		const q = navQuery.trim().toLowerCase();
		if (!q) return categories;
		return categories
			.map((category) => ({
				...category,
				tools: category.tools.filter((tool) => matchesQuery(tool.id, q)),
			}))
			.filter((category) => category.tools.length > 0);
	});

	let filteredFavoriteTools = $derived.by(() => {
		const q = navQuery.trim().toLowerCase();
		const allTools = categories.flatMap((c) => c.tools);
		return allTools.filter((tool) => $favorites.has(tool.id) && matchesQuery(tool.id, q));
	});

	function currentTool() {
		return $page.params.tool ?? '';
	}

	function onKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && sidebarOpen) sidebarOpen = false;
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>BokuNoDevToys</title>
</svelte:head>

<svelte:window onkeydown={onKeydown} />

<!--
	Raster der Seitenleiste (Notiz „Struktur“): alle Texte stehen auf einer linken Linie (px-4 der Leiste),
	Pfeile auf der rechten Kante. Zeilen mit Hover-Fläche gleichen ihren Innenabstand mit -mx-2 px-2 aus,
	damit der Text nicht von der Linie rückt. Gruppen unterscheiden sich über Schriftgröße und Gewicht, nicht über Einrückung.
-->
<div class="flex h-screen bg-slate-950 text-slate-200 overflow-hidden">
	{#if sidebarOpen}
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<div class="fixed inset-0 z-20 bg-slate-950 lg:hidden" aria-hidden="true" onclick={() => sidebarOpen = false}></div>
	{/if}

	<aside id="sidebar" aria-label={$t('nav').navigation} class="
		fixed lg:static inset-y-0 left-0 z-30 w-72 max-w-[85%] bg-slate-900 flex flex-col
		transition-[opacity,visibility] duration-200 motion-reduce:transition-none
		{sidebarOpen ? '' : 'max-lg:invisible max-lg:opacity-0'}
	">
		<div class="px-4 pt-5 pb-4">
			<a href="/" class="inline-block" onclick={() => sidebarOpen = false}>
				<img src={logo} alt="BokuNo DevToys" width="130" height="47" />
			</a>
		</div>

		<div class="px-4 pb-2">
			<label for="nav-search" class="sr-only">{$t('nav').searchLabel}</label>
			<div class="relative">
				<svg class="w-4 h-4 text-slate-300 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-4.35-4.35M17 10a7 7 0 11-14 0 7 7 0 0114 0z"/>
				</svg>
				<input
					id="nav-search"
					type="text"
					bind:value={navQuery}
					placeholder={$t('nav').searchPlaceholder}
					class="w-full bg-slate-800 border border-slate-700 rounded-md pl-9 pr-3 py-1.5 text-slate-200 placeholder-slate-300 focus:outline-none focus:border-violet-500 text-base"
				/>
			</div>
		</div>

		<nav class="flex-1 overflow-y-auto px-4 py-2" aria-label="Tools" aria-live="polite">
			{#if filteredFavoriteTools.length > 0}
				{@const isFavoritesOpen = navQuery.trim() ? true : openCats.has(FAVORITES_KEY)}
				<div class="mb-4">
					<button
						onclick={() => toggleCat(FAVORITES_KEY)}
						aria-expanded={isFavoritesOpen}
						class="-mx-2 px-2 w-[calc(100%+1rem)] grid grid-cols-[minmax(0,1fr)_1rem] items-center gap-2 py-1.5 rounded-md text-left hover:bg-slate-800 transition-colors"
					>
						<span class="text-xs font-semibold uppercase tracking-wider text-amber-400">{$t('nav').favoritesTitle}</span>
						<svg class="w-4 h-4 text-slate-300 {isFavoritesOpen ? 'rotate-180' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
						</svg>
					</button>
					{#if isFavoritesOpen}
						<ul>
							{#each filteredFavoriteTools as tool}
								<li>
									<a
										href="/tools/{tool.id}"
										onclick={() => sidebarOpen = false}
										aria-current={currentTool() === tool.id ? 'page' : undefined}
										class="-mx-2 px-2 block py-1 rounded-md text-base transition-colors
											{currentTool() === tool.id
												? 'bg-violet-950 text-violet-200 font-medium'
												: 'text-slate-300 hover:text-white hover:bg-slate-800'}"
									>{($t('tools') as Record<string, {name: string} | undefined>)[tool.id]?.name ?? tool.id}</a>
								</li>
							{/each}
						</ul>
					{/if}
				</div>
			{/if}
			{#if navQuery.trim() && filteredNavCategories.length === 0 && filteredFavoriteTools.length === 0}
				<p class="py-2 text-base text-slate-300">{$t('nav').noResults}</p>
			{/if}
			{#each filteredNavCategories as category}
				{@const isOpen = navQuery.trim() ? true : openCats.has(category.key)}
				{@const hasActive = category.tools.some(t => t.id === currentTool())}
				<div class="mb-4">
					<button
						onclick={() => toggleCat(category.key)}
						aria-expanded={isOpen}
						class="-mx-2 px-2 w-[calc(100%+1rem)] grid grid-cols-[minmax(0,1fr)_1rem] items-center gap-2 py-1.5 rounded-md text-left hover:bg-slate-800 transition-colors"
					>
						<span class="text-xs font-semibold uppercase tracking-wider {hasActive ? 'text-violet-300' : 'text-slate-300'}">{$t('cats')[category.key]}</span>
						<svg class="w-4 h-4 text-slate-300 {isOpen ? 'rotate-180' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
						</svg>
					</button>
					{#if isOpen}
						<ul>
							{#each category.tools as tool}
								<li>
									<a
										href="/tools/{tool.id}"
										onclick={() => sidebarOpen = false}
										aria-current={currentTool() === tool.id ? 'page' : undefined}
										class="-mx-2 px-2 block py-1 rounded-md text-base transition-colors
											{currentTool() === tool.id
												? 'bg-violet-950 text-violet-200 font-medium'
												: 'text-slate-300 hover:text-white hover:bg-slate-800'}"
									>{($t('tools') as Record<string, {name: string} | undefined>)[tool.id]?.name ?? tool.id}</a>
								</li>
							{/each}
						</ul>
					{/if}
				</div>
			{/each}
		</nav>

		<div class="px-4 pt-4 pb-5 bg-slate-950 space-y-3">
			<div class="flex items-center justify-between gap-2">
				<span id="lang-label" class="text-xs text-slate-300">{$t('nav').language}</span>
				<div class="flex gap-1" role="group" aria-labelledby="lang-label">
					<button onclick={() => lang.set('en')} aria-pressed={$lang === 'en'} aria-label="English" class="text-xs px-2 py-1 rounded-md transition-colors {$lang === 'en' ? 'bg-violet-700 text-white' : 'text-slate-300 hover:text-white hover:bg-slate-800'}">EN</button>
					<button onclick={() => lang.set('de')} aria-pressed={$lang === 'de'} aria-label="Deutsch" class="text-xs px-2 py-1 rounded-md transition-colors {$lang === 'de' ? 'bg-violet-700 text-white' : 'text-slate-300 hover:text-white hover:bg-slate-800'}">DE</button>
				</div>
			</div>
			<ul class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
				<li><a href="https://github.com/BokuNoMaxi/BokuNoDevToys" target="_blank" rel="noopener noreferrer" class="hover:text-white underline-offset-2 hover:underline">{$t('footer').sourceCode}</a></li>
				<li><a href="/mcp-connector" class="hover:text-white underline-offset-2 hover:underline">{$t('footer').mcp}</a></li>
				<li><a href="/impressum" class="hover:text-white underline-offset-2 hover:underline">Impressum / Legal</a></li>
				<li><button id="cookie-settings-button" type="button" onclick={() => consentActions.reopen()} class="hover:text-white underline-offset-2 hover:underline">{$t('footer').cookieSettings}</button></li>
				<li><a href="https://bokunocompany.at" target="_blank" rel="noopener noreferrer" class="hover:text-white underline-offset-2 hover:underline">bokunocompany.at</a></li>
			</ul>
			<p class="text-xs text-slate-300">&copy; {new Date().getFullYear()} BokuNoDevToys · <span class="font-mono">{commitHash}</span></p>
		</div>
	</aside>

	<div class="flex-1 flex flex-col min-w-0">
		<header class="lg:hidden flex items-center gap-4 px-4 py-2 bg-slate-900" aria-label={$t('nav').mobileHeader}>
			<button
				onclick={() => sidebarOpen = !sidebarOpen}
				aria-expanded={sidebarOpen}
				aria-controls="sidebar"
				class="flex items-center gap-2 px-2 py-2 -mx-2 rounded-md text-base text-slate-200 hover:bg-slate-800 hover:text-white"
			>
				<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/>
				</svg>
				{$t('nav').menu}
			</button>
			<a href="/" class="shrink-0"><img src={logo} alt="BokuNo DevToys" width="100" height="36" /></a>
			<div class="ml-auto flex gap-1" role="group" aria-label={$t('nav').language}>
				<button onclick={() => lang.set('en')} aria-pressed={$lang === 'en'} aria-label="English" class="text-xs px-2 py-1 rounded-md transition-colors {$lang === 'en' ? 'bg-violet-700 text-white' : 'text-slate-300'}">EN</button>
				<button onclick={() => lang.set('de')} aria-pressed={$lang === 'de'} aria-label="Deutsch" class="text-xs px-2 py-1 rounded-md transition-colors {$lang === 'de' ? 'bg-violet-700 text-white' : 'text-slate-300'}">DE</button>
			</div>
		</header>

		<main class="flex-1 overflow-y-auto p-6 lg:p-8">
			{@render children()}
		</main>
	</div>
</div>

<CookieNotice />

