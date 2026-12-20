<!-- SPDX-License-Identifier: AGPL-3.0-only
     Copyright (C) 2026 Markus Ketterer -->
<!--
	Kürzt Pfade, Dateinamen und URLs in der Mitte (Obsidian-Notiz „Typographie“): Der Anfang darf
	schrumpfen, das Ende bleibt stehen. Screenreader bekommen immer den ganzen Text.
-->
<script lang="ts">
	let { text, keep = 12, class: cls = '' }: { text: string; keep?: number; class?: string } = $props();

	let parts = $derived.by(() => {
		const chars = [...text];
		const n = chars.length > keep * 2 ? keep : 0;
		return [chars.slice(0, chars.length - n).join(''), chars.slice(chars.length - n).join('')];
	});
</script>

<span class="min-w-0 {cls}">
	<span class="sr-only">{text}</span>
	<span class="flex min-w-0 whitespace-pre" aria-hidden="true"><span class="min-w-0 overflow-hidden text-ellipsis">{parts[0]}</span><span class="shrink-0">{parts[1]}</span></span>
</span>
