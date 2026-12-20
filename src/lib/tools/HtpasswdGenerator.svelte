<script lang="ts">
	import { htpasswdEntry as createHtpasswdEntry } from '$lib/core/security';
	import { t } from '$lib/i18n';

	let username = $state('');
	let password = $state('');
	let htpasswdEntry = $state('');
	let generating = $state(false);
	let error = $state('');

	let protectedPath = $state('/var/www/html');
	let htpasswdPath = $state('/etc/apache2/.htpasswd');

	let domainConditions = $state<string[]>([]);
	let newDomain = $state('');

	let ipExclusions = $state<string[]>([]);
	let newIp = $state('');

	let copied = $state<Record<string, boolean>>({});

	async function generate() {
		error = '';
		htpasswdEntry = '';
		if (!username.trim() || !password.trim()) { error = $t('htpasswd').requiredFields; return; }
		generating = true;
		try {
			htpasswdEntry = await createHtpasswdEntry(username, password);
		} catch (e) {
			error = $t('htpasswd').hashError;
		}
		generating = false;
	}

	function addDomain() {
		const d = newDomain.trim();
		if (d && !domainConditions.includes(d)) { domainConditions = [...domainConditions, d]; }
		newDomain = '';
	}

	function addIp() {
		const ip = newIp.trim();
		if (ip && !ipExclusions.includes(ip)) { ipExclusions = [...ipExclusions, ip]; }
		newIp = '';
	}

	function copy(key: string, text: string) {
		navigator.clipboard.writeText(text);
		copied = { ...copied, [key]: true };
		setTimeout(() => { copied = { ...copied, [key]: false }; }, 2000);
	}

	let htaccessContent = $derived.by(() => {
		const lines: string[] = [];

		if (ipExclusions.length > 0) {
			lines.push('# Allow specific IPs without auth');
			for (const ip of ipExclusions) {
				if (ip.includes('/')) {
					lines.push(`Require ip ${ip}`);
				} else {
					lines.push(`Require ip ${ip}`);
				}
			}
			lines.push('');
		}

		if (domainConditions.length > 0) {
			for (const domain of domainConditions) {
				lines.push(`<If "%{HTTP_HOST} == '${domain}'">`);
				lines.push(`  AuthType Basic`);
				lines.push(`  AuthName "Restricted Area"`);
				lines.push(`  AuthUserFile ${htpasswdPath}`);
				if (ipExclusions.length > 0) {
					lines.push(`  <RequireAny>`);
					lines.push(`    Require valid-user`);
					for (const ip of ipExclusions) {
						lines.push(`    Require ip ${ip}`);
					}
					lines.push(`  </RequireAny>`);
				} else {
					lines.push(`  Require valid-user`);
				}
				lines.push(`</If>`);
				lines.push('');
			}
		} else {
			lines.push(`AuthType Basic`);
			lines.push(`AuthName "Restricted Area"`);
			lines.push(`AuthUserFile ${htpasswdPath}`);
			if (ipExclusions.length > 0) {
				lines.push(`<RequireAny>`);
				lines.push(`  Require valid-user`);
				for (const ip of ipExclusions) {
					lines.push(`  Require ip ${ip}`);
				}
				lines.push(`</RequireAny>`);
			} else {
				lines.push(`Require valid-user`);
			}
		}

		return lines.join('\n');
	});
</script>

<div class="space-y-6">
	<!-- Credentials -->
	<div class="bg-slate-800 rounded-xl p-6">
		<h2 class="text-base font-semibold text-slate-300 uppercase tracking-wider mb-5">{$t('htpasswd').credentials}</h2>
		<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
			<div>
				<label class="block text-xs text-slate-300 mb-1.5" for="hp-username">{$t('htpasswd').username}</label>
				<input id="hp-username" type="text" bind:value={username} placeholder="admin"
					class="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-slate-200 placeholder-slate-300 focus:outline-none focus:border-violet-500" />
			</div>
			<div>
				<label class="block text-xs text-slate-300 mb-1.5" for="hp-password">{$t('htpasswd').password}</label>
				<input id="hp-password" type="password" bind:value={password} placeholder="••••••••"
					class="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-slate-200 placeholder-slate-300 focus:outline-none focus:border-violet-500" />
			</div>
		</div>
		{#if error}<p class="mt-2 text-red-300 text-base" role="alert">{error}</p>{/if}
		<button onclick={generate} disabled={generating} class="mt-4 px-6 py-2.5 bg-violet-700 hover:bg-violet-800 disabled:bg-slate-700 disabled:text-slate-200 disabled:cursor-not-allowed text-white rounded-md font-medium transition-colors">
			{generating ? $t('htpasswd').generating : $t('htpasswd').generate}
		</button>

		{#if htpasswdEntry}
			<div class="mt-4">
				<div class="text-xs text-slate-300 mb-1.5">{$t('htpasswd').htpasswdEntry}</div>
				<div class="flex items-start gap-3 bg-slate-900 rounded-md px-4 py-3">
					<code class="flex-1 text-base font-mono text-violet-300 break-all">{htpasswdEntry}</code>
					<button onclick={() => copy('entry', htpasswdEntry)} class="text-xs text-slate-300 hover:text-slate-100 shrink-0 transition-colors">
						{copied['entry'] ? '✓' : $t('htpasswd').copy}
					</button>
				</div>
				<p class="text-xs text-slate-300 mt-1.5">{$t('htpasswd').htpasswdEntryHint} <code class="text-slate-300">{htpasswdPath}</code></p>
			</div>
		{/if}
	</div>

	<!-- Paths -->
	<div class="bg-slate-800 rounded-xl p-6">
		<h2 class="text-base font-semibold text-slate-300 uppercase tracking-wider mb-5">{$t('htpasswd').paths}</h2>
		<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
			<div>
				<label class="block text-xs text-slate-300 mb-1.5" for="hp-dir">{$t('htpasswd').protectedDir}</label>
				<input id="hp-dir" type="text" bind:value={protectedPath} class="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-slate-200 focus:outline-none focus:border-violet-500 font-mono text-base" />
			</div>
			<div>
				<label class="block text-xs text-slate-300 mb-1.5" for="hp-file">{$t('htpasswd').htpasswdFile}</label>
				<input id="hp-file" type="text" bind:value={htpasswdPath} class="w-full bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-slate-200 focus:outline-none focus:border-violet-500 font-mono text-base" />
			</div>
		</div>
	</div>

	<!-- Domain Conditions -->
	<div class="bg-slate-800 rounded-xl p-6">
		<h2 class="text-base font-semibold text-slate-300 uppercase tracking-wider mb-2">{$t('htpasswd').domainConditions} <span class="text-slate-300 font-normal normal-case text-xs">{$t('htpasswd').domainConditionsHint}</span></h2>
		<div class="flex gap-3 mt-4">
			<input type="text" bind:value={newDomain} placeholder="example.com"
				onkeydown={(e) => e.key === 'Enter' && addDomain()}
				class="flex-1 bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-slate-200 placeholder-slate-300 focus:outline-none focus:border-violet-500 font-mono text-base" />
			<button onclick={addDomain} class="px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-md transition-colors">{$t('htpasswd').addDomain}</button>
		</div>
		{#if domainConditions.length > 0}
			<div class="mt-3 flex flex-wrap gap-2">
				{#each domainConditions as domain}
					<span class="flex items-center gap-2 bg-slate-900 rounded-full px-3 py-1 text-base font-mono text-sky-300">
						{domain}
						<button onclick={() => { domainConditions = domainConditions.filter(d => d !== domain); }} class="text-slate-300 hover:text-red-300 transition-colors" aria-label="{$t('htpasswd').remove} {domain}">✕</button>
					</span>
				{/each}
			</div>
		{/if}
	</div>

	<!-- IP Exclusions -->
	<div class="bg-slate-800 rounded-xl p-6">
		<h2 class="text-base font-semibold text-slate-300 uppercase tracking-wider mb-2">{$t('htpasswd').ipExclusions} <span class="text-slate-300 font-normal normal-case text-xs">{$t('htpasswd').ipExclusionsHint}</span></h2>
		<div class="flex gap-3 mt-4">
			<input type="text" bind:value={newIp} placeholder="192.168.1.0/24 or 10.0.0.1"
				onkeydown={(e) => e.key === 'Enter' && addIp()}
				class="flex-1 bg-slate-900 border border-slate-700 rounded-md px-4 py-2.5 text-slate-200 placeholder-slate-300 focus:outline-none focus:border-violet-500 font-mono text-base" />
			<button onclick={addIp} class="px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-md transition-colors">{$t('htpasswd').addIp}</button>
		</div>
		{#if ipExclusions.length > 0}
			<div class="mt-3 flex flex-wrap gap-2">
				{#each ipExclusions as ip}
					<span class="flex items-center gap-2 bg-slate-900 rounded-full px-3 py-1 text-base font-mono text-emerald-400">
						{ip}
						<button onclick={() => { ipExclusions = ipExclusions.filter(i => i !== ip); }} class="text-slate-300 hover:text-red-300 transition-colors" aria-label="{$t('htpasswd').remove} {ip}">✕</button>
					</span>
				{/each}
			</div>
		{/if}
	</div>

	<!-- .htaccess Preview -->
	<div class="bg-slate-800 rounded-xl p-6">
		<div class="flex items-center justify-between mb-4">
			<h2 class="text-base font-semibold text-slate-300 uppercase tracking-wider">{$t('htpasswd').htaccessTitle}</h2>
			<button onclick={() => copy('htaccess', htaccessContent)} class="text-base px-3 py-1 rounded-md border border-slate-600 hover:border-violet-500 text-slate-300 hover:text-violet-300 transition-colors">
				{copied['htaccess'] ? $t('htpasswd').copied : $t('htpasswd').copy}
			</button>
		</div>
		<pre class="bg-slate-900 rounded-md p-4 text-base font-mono text-emerald-400 overflow-x-auto whitespace-pre">{htaccessContent}</pre>
		<p class="text-xs text-slate-300 mt-2">{$t('htpasswd').htaccessHint} <code class="text-slate-300">{protectedPath}/.htaccess</code></p>
	</div>
</div>
