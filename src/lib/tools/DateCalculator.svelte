<script lang="ts">
	import { t } from '$lib/i18n';
	import { shiftDate, diffDates } from '$lib/core/datetime';

	let baseDate = $state(new Date().toISOString().slice(0, 10));
	let baseTime = $state(new Date().toTimeString().slice(0, 5));
	let operation = $state<'add' | 'sub'>('add');

	let years = $state(0);
	let months = $state(0);
	let days = $state(0);
	let hours = $state(0);
	let minutes = $state(0);
	let seconds = $state(0);

	let result = $state('');
	let diffResult = $state('');
	let error = $state('');

	let dateA = $state(new Date().toISOString().slice(0, 10));
	let timeA = $state('12:00');
	let dateB = $state(new Date().toISOString().slice(0, 10));
	let timeB = $state('12:00');

	function pad(n: number) { return String(Math.floor(Math.abs(n))).padStart(2, '0'); }

	function calculate() {
		const dc = $t('dateCalc');
		error = '';
		result = '';
		if (!baseDate) { error = dc.enterDate; return; }
		try {
			const sign = operation === 'add' ? 1 : -1;
			const res = shiftDate(baseDate, baseTime, { years, months, days, hours, minutes, seconds }, sign);
			if (res === null) { error = dc.invalidDate; return; }
			result = res;
		} catch (e) {
			error = `${dc.error}: ${(e as Error).message}`;
		}
	}

	function calculateDiff() {
		const dc = $t('dateCalc');
		diffResult = '';
		try {
			const d = diffDates(dateA, timeA, dateB, timeB);
			if (d === null) { diffResult = dc.invalidDates; return; }
			const direction = d.bAfterA ? dc.bAfterA : dc.aAfterB;

			diffResult = [
				direction,
				'',
				`${dc.total}: ${d.totalDays} ${dc.daysUnit} / ${d.totalHours} ${dc.hoursUnit} / ${d.totalMinutes} ${dc.minutesUnit} / ${d.totalSeconds} ${dc.secondsUnit}`,
				'',
				`${dc.breakdown}: ${d.years} y, ${d.months} m, ${d.days} d, ${pad(d.hours)} h, ${pad(d.minutes)} min, ${pad(d.seconds)} s`,
			].join('\n');
		} catch (e) {
			diffResult = `${$t('dateCalc').error}: ${(e as Error).message}`;
		}
	}

	function copy(text: string) { navigator.clipboard.writeText(text); }
</script>

<div class="space-y-8">
	<div class="bg-slate-800 rounded-xl p-6 space-y-5">
		<h2 class="text-base font-semibold text-slate-300 uppercase tracking-wider">{$t('dateCalc').calcTitle}</h2>

		<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
			<div>
				<label class="block text-xs text-slate-300 mb-1.5" for="dc-date">{$t('dateCalc').startDate}</label>
				<input id="dc-date" type="date" bind:value={baseDate}
					class="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-slate-200 focus:outline-none focus:border-violet-500 font-mono" />
			</div>
			<div>
				<label class="block text-xs text-slate-300 mb-1.5" for="dc-time">{$t('dateCalc').startTime}</label>
				<input id="dc-time" type="time" bind:value={baseTime}
					class="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-slate-200 focus:outline-none focus:border-violet-500 font-mono" />
			</div>
		</div>

		<div class="flex gap-3" role="group" aria-label="{$t('dateCalc').add} / {$t('dateCalc').subtract}">
			<button onclick={() => operation = 'add'}
				aria-pressed={operation === 'add'}
				class="flex-1 py-2 rounded-md font-medium transition-colors {operation === 'add' ? 'bg-emerald-800 text-white' : 'bg-slate-700 text-slate-200 hover:text-white'}">
				{$t('dateCalc').add}
			</button>
			<button onclick={() => operation = 'sub'}
				aria-pressed={operation === 'sub'}
				class="flex-1 py-2 rounded-md font-medium transition-colors {operation === 'sub' ? 'bg-rose-800 text-white' : 'bg-slate-700 text-slate-200 hover:text-white'}">
				{$t('dateCalc').subtract}
			</button>
		</div>

		<div class="grid grid-cols-3 sm:grid-cols-6 gap-3">
			{#each [
				{ labelKey: 'years' as const, val: years, set: (v: number) => years = v },
				{ labelKey: 'months' as const, val: months, set: (v: number) => months = v },
				{ labelKey: 'days' as const, val: days, set: (v: number) => days = v },
				{ labelKey: 'hours' as const, val: hours, set: (v: number) => hours = v },
				{ labelKey: 'minutes' as const, val: minutes, set: (v: number) => minutes = v },
				{ labelKey: 'seconds' as const, val: seconds, set: (v: number) => seconds = v },
			] as field}
				<div>
					<label class="block text-xs text-slate-300 mb-1.5" for="dc-{field.labelKey}">{$t('dateCalc')[field.labelKey]}</label>
					<input id="dc-{field.labelKey}" type="number" min="0" value={field.val}
						oninput={(e) => field.set(parseInt((e.target as HTMLInputElement).value) || 0)}
						class="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2.5 text-slate-200 focus:outline-none focus:border-violet-500 font-mono text-center" />
				</div>
			{/each}
		</div>

		<button onclick={calculate} class="w-full px-5 py-2.5 bg-violet-700 hover:bg-violet-800 text-white rounded-md font-medium transition-colors">
			{$t('dateCalc').calculate}
		</button>

		{#if error}<p class="text-red-300 text-base" role="alert">{error}</p>{/if}
		{#if result}
			<div class="flex items-center gap-3 bg-slate-900 rounded-md px-4 py-3">
				<span class="font-mono text-emerald-400 text-xl flex-1">{result}</span>
				<button onclick={() => copy(result)} class="text-xs text-slate-300 hover:text-slate-100 transition-colors">{$t('dateCalc').copy}</button>
			</div>
		{/if}
	</div>

	<div class="bg-slate-800 rounded-xl p-6 space-y-5">
		<h2 class="text-base font-semibold text-slate-300 uppercase tracking-wider">{$t('dateCalc').diffTitle}</h2>

		<div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
			<fieldset class="space-y-3">
				<legend class="text-xs text-slate-300 font-medium uppercase">{$t('dateCalc').dateA}</legend>
				<input type="date" bind:value={dateA}
					aria-label="{$t('dateCalc').dateA} — {$t('dateCalc').startDate}"
					class="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-slate-200 focus:outline-none focus:border-violet-500 font-mono" />
				<input type="time" bind:value={timeA}
					aria-label="{$t('dateCalc').dateA} — {$t('dateCalc').startTime}"
					class="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-slate-200 focus:outline-none focus:border-violet-500 font-mono" />
			</fieldset>
			<fieldset class="space-y-3">
				<legend class="text-xs text-slate-300 font-medium uppercase">{$t('dateCalc').dateB}</legend>
				<input type="date" bind:value={dateB}
					aria-label="{$t('dateCalc').dateB} — {$t('dateCalc').startDate}"
					class="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-slate-200 focus:outline-none focus:border-violet-500 font-mono" />
				<input type="time" bind:value={timeB}
					aria-label="{$t('dateCalc').dateB} — {$t('dateCalc').startTime}"
					class="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-slate-200 focus:outline-none focus:border-violet-500 font-mono" />
			</fieldset>
		</div>

		<button onclick={calculateDiff} class="w-full px-5 py-2.5 bg-violet-700 hover:bg-violet-800 text-white rounded-md font-medium transition-colors">
			{$t('dateCalc').calcDiff}
		</button>

		{#if diffResult}
			<div class="bg-slate-900 rounded-md px-4 py-3">
				<pre class="font-mono text-sky-300 text-base whitespace-pre">{diffResult}</pre>
			</div>
		{/if}
	</div>
</div>
