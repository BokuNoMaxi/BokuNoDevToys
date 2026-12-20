<script lang="ts">
	import { onMount } from 'svelte';
	import { t } from '$lib/i18n';
	import {
		buildColorScale, defaultIntensity, colorScaleCode, parseToRgb, rgbToHex,
		SCALE_MAX_INTENSITY, type ScaleFormat, type ScaleStep,
	} from '$lib/core/color';

	const START = '#8b5cf6';

	let input = $state(START);
	let valid = $state(START);
	let invalid = $state(false);
	let intensity = $state(defaultIntensity(START) ?? 1);
	let format = $state<ScaleFormat>('css-hex');
	let copiedKey = $state<string | null>(null);
	let announcement = $state('');
	let hasEyeDropper = $state(false);

	onMount(() => { hasEyeDropper = 'EyeDropper' in window; });

	let scale = $derived(buildColorScale(valid, intensity));
	let code = $derived(scale ? colorScaleCode(scale, format) : '');
	let pickerValue = $derived(rgbToHex(parseToRgb(valid) ?? { r: 139, g: 92, b: 246 }));

	const usageKeys = ['50', '100', '300', '500', '600', '700', '900'] as const;
	const formats: { id: ScaleFormat; key: 'fmtHex' | 'fmtOklch' | 'fmtSass' }[] = [
		{ id: 'css-hex', key: 'fmtHex' },
		{ id: 'css-oklch', key: 'fmtOklch' },
		{ id: 'sass', key: 'fmtSass' },
	];

	function setBrand(value: string) {
		input = value;
		const start = defaultIntensity(value);
		if (start === null) { invalid = true; return; }
		invalid = false;
		valid = value;
		intensity = start;
	}

	async function pickFromScreen() {
		try {
			const res = await new (window as any).EyeDropper().open();
			setBrand(res.sRGBHex);
		} catch {
			// Abbrechen (Esc) ist kein Fehler
		}
	}

	async function copy(key: string, value: string) {
		try {
			await navigator.clipboard.writeText(value);
		} catch {
			return;
		}
		copiedKey = key;
		announcement = $t('colorScale').announce + value;
		setTimeout(() => { if (copiedKey === key) copiedKey = null; }, 1500);
	}

	function usage(step: ScaleStep): string {
		return step.name === 'brand'
			? $t('colorScale').brandUsage
			: $t('colorScale').usage[step.name as (typeof usageKeys)[number]];
	}
</script>

<div class="space-y-4">
	<div class="bg-slate-800 rounded-xl p-6 space-y-4">
		<div>
			<label class="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2" for="cs-input">{$t('colorScale').brandLabel}</label>
			<div class="flex flex-wrap gap-3">
				<input
					type="color"
					value={pickerValue}
					oninput={(e) => setBrand((e.target as HTMLInputElement).value)}
					aria-label={$t('colorScale').pickerAria}
					class="h-11 w-12 shrink-0 rounded-md cursor-pointer border border-slate-600 bg-slate-900 p-0.5"
				/>
				<input
					id="cs-input"
					type="text"
					value={input}
					oninput={(e) => setBrand((e.target as HTMLInputElement).value)}
					aria-describedby="cs-input-hint"
					aria-invalid={invalid}
					placeholder={$t('colorScale').placeholder}
					class="flex-1 min-w-[10rem] bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-slate-200 font-mono text-base focus:outline-none focus:border-violet-500"
					spellcheck="false"
					autocomplete="off"
				/>
				{#if hasEyeDropper}
					<button type="button" onclick={pickFromScreen} class="shrink-0 px-3 py-2.5 rounded-md text-base bg-slate-700 text-slate-200 hover:bg-slate-600 hover:text-white transition-colors">
						{$t('colorScale').eyedropper}
					</button>
				{/if}
			</div>
			<p id="cs-input-hint" class="mt-1.5 text-xs text-slate-300">{$t('colorScale').brandHint}</p>
		</div>

		{#if invalid}
			<p class="text-red-300 text-base" role="alert">{$t('colorScale').invalid}</p>
		{/if}

		<div>
			<label class="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2" for="cs-intensity">
				{$t('colorScale').intensity}: <span class="font-mono text-violet-300">{intensity.toFixed(2)}</span>
			</label>
			<input
				id="cs-intensity"
				type="range"
				min="0"
				max={SCALE_MAX_INTENSITY}
				step="0.01"
				bind:value={intensity}
				aria-describedby="cs-intensity-hint"
				class="w-full accent-violet-500"
			/>
			<p id="cs-intensity-hint" class="mt-1.5 text-xs text-slate-300">{$t('colorScale').intensityHint}</p>
		</div>
	</div>

	{#if scale}
		<div class="bg-slate-800 rounded-xl p-6 space-y-4">
			<h2 class="text-xs font-semibold text-slate-300 uppercase tracking-wider">
				{$t('colorScale').scaleTitle}
				<span class="normal-case tracking-normal font-normal">· {$t('colorScale').hue} {Math.round(scale.hue)}°</span>
			</h2>
			<ul class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
				{#each [scale.brand, ...scale.steps] as step (step.name)}
					<li class="bg-slate-900 rounded-md overflow-hidden">
						<div class="h-16" style="background:{step.hex}" aria-hidden="true"></div>
						<div class="p-3 space-y-1">
							<div class="flex items-center justify-between gap-2">
								<span class="font-semibold text-slate-200 text-base">{step.name === 'brand' ? $t('colorScale').brand : step.name}</span>
								<span class="font-mono text-base text-emerald-400">{step.hex}</span>
							</div>
							<p class="text-xs text-slate-300">{$t('colorScale').usageLabel}: {usage(step)}</p>
							<p class="text-xs text-slate-300">{$t('colorScale').contrastWhite}: <span class="font-mono">{step.contrastWhite.toFixed(2)}:1</span></p>
							<p class="text-xs text-slate-300">{$t('colorScale').contrast900}: <span class="font-mono">{step.contrast900 === null ? '–' : step.contrast900.toFixed(2) + ':1'}</span></p>
							<button
								type="button"
								onclick={() => copy(step.name, step.hex)}
								aria-label="{$t('colorScale').copy} {step.name === 'brand' ? $t('colorScale').brand : step.name} {step.hex}"
								class="text-xs text-slate-300 hover:text-slate-100 transition-colors"
							>
								{copiedKey === step.name ? '✓ ' + $t('colorScale').copied : $t('colorScale').copy}
							</button>
						</div>
					</li>
				{/each}
			</ul>
		</div>

		<div class="bg-slate-800 rounded-xl p-6 space-y-4">
			<h2 class="text-xs font-semibold text-slate-300 uppercase tracking-wider">{$t('colorScale').previewTitle}</h2>
			<div class="bg-white rounded-md p-5 grid grid-cols-1 sm:grid-cols-2 gap-5" aria-hidden="true" inert>
				<div class="space-y-1.5">
					<p class="text-xs text-slate-600">{$t('colorScale').previewButton}</p>
					<div class="flex flex-wrap gap-2">
						<span class="inline-block rounded-md px-4 py-2 text-base font-semibold text-white" style="background:{scale.steps[4].hex}">{$t('colorScale').previewButton}</span>
						<span class="inline-block rounded-md px-4 py-2 text-base font-semibold text-white" style="background:{scale.steps[5].hex}">{$t('colorScale').previewButtonHover}</span>
					</div>
				</div>
				<div class="space-y-1.5">
					<p class="text-xs text-slate-600">{$t('colorScale').previewLink}</p>
					<span class="inline-block text-base underline" style="color:{scale.steps[4].hex}">{$t('colorScale').previewLink}</span>
				</div>
				<div class="space-y-1.5">
					<p class="text-xs text-slate-600">{$t('colorScale').previewNotice}</p>
					<div class="rounded-md px-4 py-3 text-base" style="background:{scale.steps[1].hex};color:{scale.steps[6].hex}">{$t('colorScale').previewNoticeText}</div>
				</div>
				<div class="space-y-1.5">
					<p class="text-xs text-slate-600">{$t('colorScale').previewInput}</p>
					<div class="rounded-md border-2 px-3 py-2 text-base bg-white" style="border-color:{scale.steps[3].hex};color:{scale.steps[6].hex}">{$t('colorScale').previewInputText}</div>
				</div>
			</div>
			<p class="text-xs text-slate-300">{$t('colorScale').previewNote}</p>
		</div>

		<div class="bg-slate-800 rounded-xl p-6 space-y-4">
			<h2 class="text-xs font-semibold text-slate-300 uppercase tracking-wider">{$t('colorScale').exportTitle}</h2>
			<div class="flex flex-wrap items-center gap-2">
				<div role="group" aria-label={$t('colorScale').exportFormat} class="flex flex-wrap gap-2">
					{#each formats as f}
						<button
							type="button"
							onclick={() => (format = f.id)}
							aria-pressed={format === f.id}
							class="px-3 py-1.5 rounded-md text-base transition-colors {format === f.id ? 'bg-violet-700 text-white' : 'bg-slate-700 text-slate-200 hover:bg-slate-600 hover:text-white'}"
						>{$t('colorScale')[f.key]}</button>
					{/each}
				</div>
				<button
					type="button"
					onclick={() => copy('all', code)}
					class="ml-auto px-3 py-1.5 rounded-md text-base bg-slate-700 text-slate-200 hover:bg-slate-600 hover:text-white transition-colors"
				>{copiedKey === 'all' ? '✓ ' + $t('colorScale').copied : $t('colorScale').copyAll}</button>
			</div>
			<label for="cs-code" class="sr-only">{$t('colorScale').exportCode}</label>
			<textarea
				id="cs-code"
				readonly
				wrap="off"
				rows="12"
				value={code}
				class="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-3 text-slate-200 font-mono text-base focus:outline-none focus:border-violet-500"
				spellcheck="false"
			></textarea>
		</div>
	{/if}

	<div class="sr-only" aria-live="polite">{announcement}</div>
</div>
