<script lang="ts">
	import { t, lang } from '$lib/i18n';
	import { cronNextRuns } from '$lib/core/cron';

	type FieldMode = 'simple' | 'manual';
	interface Field { mode: FieldMode; simple: string; manual: string; }

	function field(simple: string): Field { return { mode: 'simple', simple, manual: simple }; }

	let minute  = $state(field('*'));
	let hour    = $state(field('*'));
	let day     = $state(field('*'));
	let month   = $state(field('*'));
	let weekday = $state(field('*'));

	// Command section
	let cmdUser    = $state('');
	let cmdCommand = $state('');
	let cmdParams  = $state('');

	let copied      = $state(false);
	let copiedFull  = $state(false);

	function val(f: Field) { return f.mode === 'manual' ? f.manual : f.simple; }

	let expression = $derived(`${val(minute)} ${val(hour)} ${val(day)} ${val(month)} ${val(weekday)}`);

	let fullLine = $derived.by(() => {
		const parts: string[] = [expression];
		if (cmdUser.trim()) parts.push(cmdUser.trim());
		if (cmdCommand.trim()) {
			parts.push(cmdCommand.trim() + (cmdParams.trim() ? ' ' + cmdParams.trim() : ''));
		}
		return parts.join('\t');
	});

	// Minute options
	const minuteOpts = ['*','0','*/5','*/10','*/15','*/30'];
	const hourOpts   = ['*','0','*/2','*/6','*/12'];
	const dayOpts    = ['*','1','15','*/7'];
	const monthOpts  = ['*','1','3','6','9','12'];
	const wdOpts     = ['*','1','2','3','4','5','1-5','6,0'];

	function minuteLabel(v: string) {
		const tr = $t('cronBuilder');
		if (v === '*') return tr.everyMinute;
		if (v === '0') return '0';
		if (v.startsWith('*/')) return `${tr.every} ${v.slice(2)} min`;
		return v;
	}
	function hourLabel(v: string) {
		const tr = $t('cronBuilder');
		if (v === '*') return tr.everyHour;
		if (v === '0') return `${tr.at} 00:00`;
		if (v.startsWith('*/')) return `${tr.every} ${v.slice(2)}h`;
		return v;
	}
	function dayLabel(v: string) {
		const tr = $t('cronBuilder');
		if (v === '*') return tr.everyDay;
		if (v.startsWith('*/')) return `${tr.every} ${v.slice(2)} ${tr.day}`;
		return `${tr.on} ${v}.`;
	}
	function monthLabel(v: string) {
		const tr = $t('cronBuilder');
		if (v === '*') return tr.everyDay;
		const months = tr.months;
		const n = parseInt(v);
		if (!isNaN(n)) return months[n-1] ?? v;
		return v;
	}
	function wdLabel(v: string) {
		const tr = $t('cronBuilder');
		const days = tr.weekdays;
		if (v === '*') return tr.everyDay;
		if (v === '1-5') return `${days[1]}–${days[5]}`;
		if (v === '6,0') return `${days[6]} ${tr.and} ${days[0]}`;
		const n = parseInt(v);
		if (!isNaN(n)) return days[n] ?? v;
		return v;
	}

	let description = $derived.by(() => {
		const tr = $t('cronBuilder');
		const parts: string[] = [];
		const m = val(minute), h = val(hour), d = val(day), mo = val(month), wd = val(weekday);
		if (m === '*' && h === '*') parts.push(tr.everyMinute);
		else if (m === '0' && h === '*') parts.push(tr.everyHour);
		else if (m === '0' && h === '0') parts.push(tr.everyDay);
		else {
			if (m === '*') parts.push(tr.everyMinute);
			else if (m.startsWith('*/')) parts.push(`${tr.every} ${m.slice(2)} min`);
			else parts.push(`${tr.at} :${m.padStart(2,'0')}`);
			if (h !== '*') {
				if (h.startsWith('*/')) parts.push(`${tr.every} ${h.slice(2)}h`);
				else parts.push(`${tr.at} ${h.padStart(2,'0')}:00`);
			}
		}
		if (d !== '*') parts.push(`${tr.on} ${d}.`);
		if (mo !== '*') {
			const months = tr.months;
			const n = parseInt(mo);
			parts.push(!isNaN(n) ? `in ${months[n-1] ?? mo}` : mo);
		}
		if (wd !== '*') {
			const days = tr.weekdays;
			if (wd === '1-5') parts.push(`${days[1]}–${days[5]}`);
			else if (wd === '6,0') parts.push(`${days[6]} ${tr.and} ${days[0]}`);
			else { const n = parseInt(wd); parts.push(!isNaN(n) ? (days[n] ?? wd) : wd); }
		}
		return parts.join(', ');
	});

	let nextRuns = $derived.by(() => {
		try {
			return cronNextRuns(expression, 5).map(d => d.toLocaleString($lang === 'de' ? 'de-AT' : 'en-US', {
				weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit',
				hour: '2-digit', minute: '2-digit'
			}));
		} catch { return []; }
	});

	function copy(text: string, which: 'expr' | 'full') {
		navigator.clipboard.writeText(text);
		if (which === 'expr') { copied = true; setTimeout(() => { copied = false; }, 2000); }
		else { copiedFull = true; setTimeout(() => { copiedFull = false; }, 2000); }
	}

	function setManual(f: Field, v: string) { f.manual = v; }
</script>

<div class="space-y-4">
	<!-- Fields -->
	{#each [
		{ label: $t('cronBuilder').minute,  f: minute,  opts: minuteOpts,  lbl: minuteLabel },
		{ label: $t('cronBuilder').hour,    f: hour,    opts: hourOpts,    lbl: hourLabel },
		{ label: $t('cronBuilder').day,     f: day,     opts: dayOpts,     lbl: dayLabel },
		{ label: $t('cronBuilder').month,   f: month,   opts: monthOpts,   lbl: monthLabel },
		{ label: $t('cronBuilder').weekday, f: weekday, opts: wdOpts,      lbl: wdLabel },
	] as { label, f, opts, lbl }}
		<div class="bg-slate-800 rounded-xl p-5">
			<div class="flex items-center justify-between mb-3">
				<h3 class="text-base font-semibold text-slate-300 uppercase tracking-wider">{label}</h3>
				<div class="flex gap-1 text-xs" role="group">
					<button
						onclick={() => f.mode = 'simple'}
						aria-pressed={f.mode === 'simple'}
						class="px-3 py-1 rounded-l-md-md border border-slate-600 transition-colors {f.mode === 'simple' ? 'bg-violet-700 text-white border-violet-700' : 'text-slate-300 hover:text-slate-100'}"
					>{$t('cronBuilder').simple}</button>
					<button
						onclick={() => f.mode = 'manual'}
						aria-pressed={f.mode === 'manual'}
						class="px-3 py-1 rounded-r-md-md border border-slate-600 border-l-0 transition-colors {f.mode === 'manual' ? 'bg-violet-700 text-white border-violet-700' : 'text-slate-300 hover:text-slate-100'}"
					>{$t('cronBuilder').manual}</button>
				</div>
			</div>
			{#if f.mode === 'simple'}
				<div class="flex flex-wrap gap-2">
					{#each opts as o}
						<button
							onclick={() => f.simple = o}
							aria-pressed={f.simple === o}
							class="px-3 py-1.5 rounded-md text-base font-mono transition-colors {f.simple === o ? 'bg-violet-700 text-white' : 'bg-slate-900 text-slate-300 hover:text-slate-100'}"
						><span class="font-bold">{o}</span><span class="ml-2 text-xs">{lbl(o)}</span></button>
					{/each}
				</div>
			{:else}
				<input
					type="text"
					value={f.manual}
					oninput={(e) => setManual(f, (e.target as HTMLInputElement).value)}
					class="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2 text-slate-300 font-mono focus:outline-none focus:border-violet-500 text-base"
					placeholder="* / */5 / 0-5 / 1,2,3"
				/>
			{/if}
		</div>
	{/each}

	<!-- Command section -->
	<div class="bg-slate-800 rounded-xl p-6 space-y-3">
		<h2 class="text-base font-semibold text-slate-300 uppercase tracking-wider">{$t('cronBuilder').command}</h2>
		<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
			<div>
				<label for="cron-user" class="block text-xs text-slate-300 mb-1">{$t('cronBuilder').user}</label>
				<input
					id="cron-user"
					bind:value={cmdUser}
					placeholder="root"
					class="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-slate-300 font-mono focus:outline-none focus:border-violet-500 text-base"
				/>
			</div>
			<div>
				<label for="cron-cmd" class="block text-xs text-slate-300 mb-1">{$t('cronBuilder').commandLabel}</label>
				<input
					id="cron-cmd"
					bind:value={cmdCommand}
					placeholder="/usr/bin/php"
					class="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-slate-300 font-mono focus:outline-none focus:border-violet-500 text-base"
				/>
			</div>
			<div>
				<label for="cron-params" class="block text-xs text-slate-300 mb-1">{$t('cronBuilder').params}</label>
				<input
					id="cron-params"
					bind:value={cmdParams}
					placeholder="/var/www/html/artisan schedule:run"
					class="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-slate-300 font-mono focus:outline-none focus:border-violet-500 text-base"
				/>
			</div>
		</div>
	</div>

	<!-- Result -->
	<div class="bg-slate-800 rounded-xl p-6 space-y-4">
		<!-- Cron expression -->
		<div>
			<div class="flex items-center justify-between mb-2">
				<h2 class="text-base font-semibold text-slate-300 uppercase tracking-wider">{$t('cronBuilder').expression}</h2>
				<button onclick={() => copy(expression, 'expr')} class="text-base px-3 py-1 rounded-md border border-slate-600 hover:border-violet-500 text-slate-300 hover:text-violet-300 transition-colors">
					{copied ? $t('cronBuilder').copied : $t('cronBuilder').copy}
				</button>
			</div>
			<p class="font-mono text-2xl text-emerald-400 bg-slate-900 rounded-md px-4 py-3 tracking-widest">{expression}</p>
		</div>

		<!-- Full crontab line -->
		{#if cmdCommand.trim()}
			<div>
				<div class="flex items-center justify-between mb-2">
					<h3 class="text-xs text-slate-300 uppercase tracking-wider">{$t('cronBuilder').fullLine}</h3>
					<button onclick={() => copy(fullLine, 'full')} class="text-xs px-3 py-1 rounded-md border border-slate-600 hover:border-violet-500 text-slate-300 hover:text-violet-300 transition-colors">
						{copiedFull ? $t('cronBuilder').copied : $t('cronBuilder').copy}
					</button>
				</div>
				<p class="font-mono text-base text-sky-300 bg-slate-900 rounded-md px-4 py-3 break-all">{fullLine}</p>
			</div>
		{/if}

		{#if description}
			<div>
				<h3 class="text-xs text-slate-300 uppercase tracking-wider mb-1">{$t('cronBuilder').description}</h3>
				<p class="text-slate-300 text-base">{description}</p>
			</div>
		{/if}
		{#if nextRuns.length > 0}
			<div>
				<h3 class="text-xs text-slate-300 uppercase tracking-wider mb-2">{$t('cronBuilder').nextRuns}</h3>
				<ol class="space-y-1">
					{#each nextRuns as run, i}
						<li class="text-base font-mono text-slate-300"><span class="text-slate-300 mr-2">{i+1}.</span>{run}</li>
					{/each}
				</ol>
			</div>
		{/if}
	</div>
</div>
