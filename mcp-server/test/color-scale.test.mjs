import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Kernlogik direkt testen (ohne MCP), damit alle 360 Farbtöne und Sonderfälle schnell geprüft werden.
const here = dirname(fileURLToPath(import.meta.url));
let core;

before(async () => {
	const out = join(mkdtempSync(join(tmpdir(), 'color-scale-')), 'color.mjs');
	await build({ entryPoints: [join(here, '../../src/lib/core/color.ts')], outfile: out, bundle: true, format: 'esm', platform: 'node', logLevel: 'silent' });
	core = await import(out);
});

const lum = (hex) => {
	const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
	return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const byName = (steps) => Object.fromEntries(steps.map(s => [s.st.name, s.hex]));

test('#c01b2b in OKLCH', () => {
	assert.match(core.convertColor('#c01b2b').oklch, /^oklch\(\.520 \.196 2[34](\.\d)?\)$/);
	assert.equal(core.convertColor('oklch(52% .196 24)').hex, '#c01b2a');
	assert.equal(core.convertColor('oklch(0.52, 0.196, 24deg)').hex, '#c01b2a');
});

test('H 255 at strength 1 matches the reference values (±1 per channel)', () => {
	const want = { 50: '#f0f6fd', 100: '#dbe9fc', 300: '#a6c7f1', 500: '#5788c7', 600: '#3a6aa7', 700: '#2b5180', 900: '#172a41' };
	const got = byName(core.scaleStages(255, 1));
	for (const [name, hex] of Object.entries(want)) {
		for (const i of [1, 3, 5]) {
			assert.ok(Math.abs(parseInt(got[name].slice(i, i + 2), 16) - parseInt(hex.slice(i, i + 2), 16)) <= 1, `${name}: ${got[name]} vs ${hex}`);
		}
	}
});

test('contrast pairs hold for every hue at strength 1', () => {
	const misses = [];
	for (let h = 0; h < 360; h++) {
		const s = byName(core.scaleStages(h, 1));
		const checks = [
			['600/white', s[600], '#ffffff', 4.5], ['600/50', s[600], s[50], 4.5],
			['500/white', s[500], '#ffffff', 3], ['500/50', s[500], s[50], 3],
			['700/100', s[700], s[100], 4.5], ['900/300', s[900], s[300], 7],
		];
		for (const [label, a, b, min] of checks) if (contrast(a, b) < min) misses.push(`H${h} ${label} ${contrast(a, b).toFixed(2)} < ${min}`);
	}
	assert.deepEqual(misses, []);
});

test('every step is inside sRGB, also at strength 1.7, and hue is preserved', () => {
	for (const k of [0, 0.5, 1, 1.7]) {
		for (let h = 0; h < 360; h += 5) {
			for (const s of core.scaleStages(h, k)) {
				assert.ok(s.oklch.c >= 0 && s.oklch.l === s.st.l && s.oklch.h === h);
				// Der ungerundete Wert liegt im Gamut: Zurückrechnen darf C nicht mehr verringern
				const again = core.oklchToRgb(s.oklch.l, s.oklch.c, s.oklch.h);
				assert.ok(Math.abs(again.oklch.c - s.oklch.c) < 1e-9, `H${h} k${k} ${s.st.name}`);
				assert.ok([again.rgb.r, again.rgb.g, again.rgb.b].every(v => v >= 0 && v <= 255));
			}
		}
	}
});

test('gamut mapping lowers chroma instead of clipping RGB', () => {
	const { rgb, oklch } = core.oklchToRgb(0.62, 0.4, 145);
	assert.ok(oklch.c < 0.4 && oklch.l === 0.62 && oklch.h === 145);
	const back = core.rgbToOklch(rgb);
	assert.ok(Math.abs(back.l - 0.62) < 0.01 && Math.abs(back.h - 145) < 2);
});

test('the brand color is never changed', () => {
	for (const hex of ['#c01b2b', '#8b5cf6', '#00ff00', '#123456']) {
		const s = core.buildColorScale(hex);
		assert.equal(s.brand.hex, hex);
		assert.equal(s.steps.length, 7);
	}
});

test('special cases: white, black, gray, invalid input', () => {
	for (const c of ['#ffffff', '#000000', '#808080']) {
		const s = core.buildColorScale(c);
		assert.equal(s.intensity, 0);
		assert.equal(s.brand.hex, core.rgbToHex(core.parseToRgb(c)));
		assert.ok(s.steps.every(x => /^#([0-9a-f]{2})\1\1$/.test(x.hex)), c);
	}
	assert.equal(core.convertColor('#fff').oklch, 'oklch(1.000 0 0)');
	assert.equal(core.convertColor('#000').oklch, 'oklch(0 0 0)');
	for (const bad of ['', 'nope', '#12', 'oklch(1 2)', 'oklch(a b c)']) {
		assert.equal(core.buildColorScale(bad), null, bad);
		assert.equal(core.convertColor(bad), null, bad);
	}
	// Kraft wird auf 0..1.7 begrenzt
	assert.equal(core.buildColorScale('#8b5cf6', 5).intensity, 1.7);
	assert.equal(core.buildColorScale('#8b5cf6', -1).intensity, 0);
});

test('intensity: above 1 only 500/600/700 change, below 1 all steps', () => {
	const c = (k) => core.scaleStages(255, k).map(s => s.oklch.c);
	const [a, b] = [c(1), c(1.5)];
	const names = core.SCALE_STAGES.map(s => s.name);
	names.forEach((n, i) => {
		const boosted = ['500', '600', '700'].includes(n);
		assert.equal(b[i] > a[i] + 1e-9 || (boosted && b[i] > a[i]), boosted, n);
		if (!boosted) assert.ok(Math.abs(b[i] - a[i]) < 1e-12, n);
	});
	assert.ok(c(0.5).every((v, i) => v < a[i]));
});

test('exports', () => {
	const s = core.buildColorScale('#c01b2b');
	assert.match(core.colorScaleCode(s, 'css-hex'), /^:root \{\n  --farbe-marke: #c01b2b;\n  --farbe-50: #[0-9a-f]{6};/);
	assert.match(core.colorScaleCode(s, 'css-oklch'), /--farbe-600: oklch\(\.520 /);
	const sass = core.colorScaleCode(s, 'sass');
	assert.match(sass, /^\$farbe-marke: #c01b2b;\n\$farbe-50: /);
	assert.match(sass, /\$primary: \$farbe-600;\n$/);
});
