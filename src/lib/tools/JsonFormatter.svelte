<script lang="ts">
	import JsonNode from '$lib/components/JsonNode.svelte';
	import { t } from '$lib/i18n';
	import { minifyJson } from '$lib/core/format';

	let input = $state('');
	let parsed = $state<unknown>(null);
	let error = $state('');
	let rawFormatted = $state('');
	let minified = $state('');
	let mode = $state<'format' | 'minify'>('format');
	let view = $state<'tree' | 'raw'>('tree');
	let copied = $state(false);

	function run(next: 'format' | 'minify') {
		mode = next;
		error = '';
		parsed = null;
		rawFormatted = '';
		minified = '';
		if (!input.trim()) return;
		try {
			const obj = JSON.parse(input);
			parsed = obj;
			if (next === 'minify') {
				minified = minifyJson(input);
			} else {
				rawFormatted = JSON.stringify(obj, null, 2);
			}
		} catch (e) {
			error = (e as Error).message;
		}
	}

	function copy() {
		navigator.clipboard.writeText(mode === 'minify' ? minified : rawFormatted);
		copied = true;
		setTimeout(() => { copied = false; }, 2000);
	}

	function handlePaste() {
		// auto-run the last chosen action after paste
		setTimeout(() => run(mode), 0);
	}
</script>

<div class="space-y-6">
	<div class="bg-slate-800 rounded-xl p-6">
		<h2 class="text-base font-semibold text-slate-300 uppercase tracking-wider mb-3">JSON</h2>
		<label for="json-input" class="sr-only">{$t('json').inputLabel}</label>
		<textarea
			id="json-input"
			bind:value={input}
			onpaste={handlePaste}
			placeholder={`{"key": "value", "array": [1, 2, 3]}`}
			rows="8"
			class="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-3 text-slate-300 placeholder-slate-300 focus:outline-none focus:border-violet-500 font-mono text-xs resize-y"
		></textarea>
		{#if error}
			<p class="mt-2 text-red-300 text-base font-mono" role="alert">{error}</p>
		{/if}
		<div class="mt-3 flex flex-wrap gap-2" role="group" aria-label={$t('json').actionsLabel}>
			<button
				onclick={() => run('format')}
				disabled={!input.trim()}
				class="px-5 py-2.5 bg-violet-700 hover:bg-violet-800 disabled:bg-slate-700 disabled:text-slate-200 disabled:cursor-not-allowed text-white rounded-md text-base font-medium transition-colors"
			>{$t('json').format}</button>
			<button
				onclick={() => run('minify')}
				disabled={!input.trim()}
				class="px-5 py-2.5 bg-slate-700 hover:bg-slate-600 disabled:bg-slate-700 disabled:text-slate-200 disabled:cursor-not-allowed text-slate-200 hover:text-white rounded-md text-base font-medium transition-colors"
			>{$t('json').minify}</button>
		</div>
	</div>

	{#if parsed !== null}
		<div class="bg-slate-800 rounded-xl p-6" aria-live="polite">
			<div class="flex items-center justify-between mb-4">
				{#if mode === 'minify'}
					<h2 class="text-base font-semibold text-slate-300 uppercase tracking-wider">{$t('json').minified}</h2>
				{:else}
					<div class="flex gap-2" role="group" aria-label={$t('json').viewLabel}>
						<button
							onclick={() => view = 'tree'}
							aria-pressed={view === 'tree'}
							class="px-3 py-1.5 rounded-md text-xs font-medium transition-colors {view === 'tree' ? 'bg-violet-700 text-white' : 'bg-slate-900 text-slate-300 hover:text-slate-100'}"
						>{$t('json').tree}</button>
						<button
							onclick={() => view = 'raw'}
							aria-pressed={view === 'raw'}
							class="px-3 py-1.5 rounded-md text-xs font-medium transition-colors {view === 'raw' ? 'bg-violet-700 text-white' : 'bg-slate-900 text-slate-300 hover:text-slate-100'}"
						>{$t('json').raw}</button>
					</div>
				{/if}
				<button onclick={copy} class="text-base px-3 py-1 rounded-md border border-slate-600 hover:border-violet-500 text-slate-300 hover:text-violet-300 transition-colors">
					{copied ? $t('json').copied : $t('json').copy}
				</button>
			</div>

			{#if mode === 'minify'}
				<pre class="bg-slate-900 rounded-md p-4 text-xs font-mono text-slate-300 max-h-[600px] overflow-y-auto whitespace-pre-wrap break-all">{minified}</pre>
			{:else if view === 'tree'}
				<div class="bg-slate-900 rounded-md p-4 font-mono text-base overflow-x-auto max-h-[600px] overflow-y-auto">
					<JsonNode value={parsed} />
				</div>
			{:else}
				<pre class="bg-slate-900 rounded-md p-4 text-xs font-mono text-slate-300 overflow-x-auto max-h-[600px] overflow-y-auto whitespace-pre">{rawFormatted}</pre>
			{/if}
		</div>
	{/if}
</div>
