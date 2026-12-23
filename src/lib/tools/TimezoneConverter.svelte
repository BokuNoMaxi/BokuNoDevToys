<script lang="ts">
	import { t } from '$lib/i18n';
	import { convertTimezone, FIXED_TZ_OFFSET } from '$lib/core/datetime';

	const bases = ['UTC', 'GMT', 'MEZ', 'MESZ'];
	const offsets = Array.from({ length: 25 }, (_, i) => i - 12);
	const fixedOffset = FIXED_TZ_OFFSET;

	let inputDate = $state(new Date().toISOString().slice(0, 10));
	let inputTime = $state(new Date().toTimeString().slice(0, 5));
	let fromBase   = $state('GMT');
	let fromOffset = $state(0);
	let toBase     = $state('MEZ');
	let toOffset   = $state(1);
	let result     = $state('');
	let error      = $state('');

	$effect(() => { if (fixedOffset[fromBase] !== undefined) fromOffset = fixedOffset[fromBase]; });
	$effect(() => { if (fixedOffset[toBase]   !== undefined) toOffset   = fixedOffset[toBase]; });

	function offsetLabel(o: number): string {
		return o === 0 ? '±0' : o > 0 ? `+${o}` : `${o}`;
	}

	function convert() {
		const tz = $t('timezone');
		error = '';
		result = '';
		if (!inputDate || !fromBase || !toBase) { error = tz.fillAll; return; }

		try {
			const res = convertTimezone(inputDate, inputTime, fromOffset, toOffset, toBase);
			if (res === null) { error = tz.invalidDate; return; }
			result = res;
		} catch (e) {
			error = `${$t('timezone').error}: ${(e as Error).message}`;
		}
	}

	function copy() { navigator.clipboard.writeText(result); }

	const selectClass = 'bg-slate-900 border border-slate-700 rounded-md px-3 py-2.5 text-slate-200 focus:outline-none focus:border-violet-500';
</script>

<div class="space-y-6">
	<div class="bg-slate-800 rounded-xl p-6 space-y-5">
		<h2 class="text-base font-semibold text-slate-300 uppercase tracking-wider">{$t('timezone').title}</h2>

		<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
			<div>
				<label class="block text-xs text-slate-300 mb-1.5" for="tz-date">{$t('timezone').date}</label>
				<input id="tz-date" type="date" bind:value={inputDate}
					class="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-slate-200 focus:outline-none focus:border-violet-500 font-mono" />
			</div>
			<div>
				<label class="block text-xs text-slate-300 mb-1.5" for="tz-time">{$t('timezone').time}</label>
				<input id="tz-time" type="time" bind:value={inputTime}
					class="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-slate-200 focus:outline-none focus:border-violet-500 font-mono" />
			</div>
		</div>

		<div class="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-end">
			<fieldset>
				<legend class="text-xs text-slate-300 mb-2 uppercase font-medium">{$t('timezone').from}</legend>
				<div class="flex gap-2">
					<select bind:value={fromBase} aria-label="{$t('timezone').from} — Zone" class="{selectClass} w-24">
						{#each bases as b}<option value={b}>{b}</option>{/each}
					</select>
					<select bind:value={fromOffset} disabled={fixedOffset[fromBase] !== undefined} aria-label="{$t('timezone').from} — Offset" class="{selectClass} flex-1 disabled:text-slate-200 disabled:cursor-not-allowed disabled:cursor-not-allowed">
						{#each offsets as o}<option value={o}>{offsetLabel(o)}</option>{/each}
					</select>
				</div>
			</fieldset>
			<div class="text-slate-300 text-xl text-center pb-2.5" aria-hidden="true">→</div>
			<fieldset>
				<legend class="text-xs text-slate-300 mb-2 uppercase font-medium">{$t('timezone').to}</legend>
				<div class="flex gap-2">
					<select bind:value={toBase} aria-label="{$t('timezone').to} — Zone" class="{selectClass} w-24">
						{#each bases as b}<option value={b}>{b}</option>{/each}
					</select>
					<select bind:value={toOffset} disabled={fixedOffset[toBase] !== undefined} aria-label="{$t('timezone').to} — Offset" class="{selectClass} flex-1 disabled:text-slate-200 disabled:cursor-not-allowed disabled:cursor-not-allowed">
						{#each offsets as o}<option value={o}>{offsetLabel(o)}</option>{/each}
					</select>
				</div>
			</fieldset>
		</div>

		<button onclick={convert} class="w-full px-5 py-2.5 bg-violet-700 hover:bg-violet-800 text-white rounded-md font-medium transition-colors">
			{$t('timezone').convert}
		</button>

		{#if error}<p class="text-red-300 text-base" role="alert">{error}</p>{/if}
		{#if result}
			<div class="flex items-center gap-3 bg-slate-900 rounded-md px-4 py-3">
				<span class="font-mono text-emerald-400 text-xl flex-1">{result}</span>
				<button onclick={copy} class="text-xs text-slate-300 hover:text-slate-100 transition-colors">{$t('timezone').copy}</button>
			</div>
		{/if}
	</div>
</div>
