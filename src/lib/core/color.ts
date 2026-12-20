import { checkContrast } from './frontend';

export interface RGB { r: number; g: number; b: number; }

export interface ColorData {
	hex: string;
	rgb: string;
	hsl: string;
	hsv: string;
	cmyk: string;
	oklch: string;
}

const CSS_NAMES: Record<string, string> = {
	red:'#ff0000',green:'#008000',blue:'#0000ff',white:'#ffffff',black:'#000000',
	yellow:'#ffff00',cyan:'#00ffff',magenta:'#ff00ff',orange:'#ffa500',purple:'#800080',
	pink:'#ffc0cb',lime:'#00ff00',navy:'#000080',teal:'#008080',silver:'#c0c0c0',gray:'#808080',
	grey:'#808080',violet:'#ee82ee',indigo:'#4b0082',maroon:'#800000',olive:'#808000',
};

export function parseToRgb(raw: string): RGB | null {
	const s = raw.trim().toLowerCase();

	if (CSS_NAMES[s]) return hexToRgb(CSS_NAMES[s]);

	const hex3 = s.match(/^#?([0-9a-f]{3})$/i);
	if (hex3) {
		const [r, g, b] = hex3[1].split('').map(c => parseInt(c + c, 16));
		return { r, g, b };
	}
	const hex6 = s.match(/^#?([0-9a-f]{6})$/i);
	if (hex6) return hexToRgb('#' + hex6[1]);

	const rgb = s.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
	if (rgb) return { r: +rgb[1], g: +rgb[2], b: +rgb[3] };

	const hsl = s.match(/^hsla?\(([\d.]+),\s*([\d.]+)%,\s*([\d.]+)%/);
	if (hsl) return hslToRgb(+hsl[1], +hsl[2] / 100, +hsl[3] / 100);

	const hsv = s.match(/^hsv\(([\d.]+),\s*([\d.]+)%,\s*([\d.]+)%/);
	if (hsv) return hsvToRgb(+hsv[1], +hsv[2] / 100, +hsv[3] / 100);

	const cmyk = s.match(/^cmyk\(([\d.]+)%,\s*([\d.]+)%,\s*([\d.]+)%,\s*([\d.]+)%/);
	if (cmyk) return cmykToRgb(+cmyk[1] / 100, +cmyk[2] / 100, +cmyk[3] / 100, +cmyk[4] / 100);

	const oklch = s.match(/^oklch\(\s*([\d.]+)(%?)[\s,]+([\d.]+)(%?)[\s,]+([\d.]+)(?:deg)?\s*(?:\/\s*[\d.]+%?\s*)?\)$/);
	if (oklch) {
		const l = +oklch[1] / (oklch[2] ? 100 : 1);
		const c = +oklch[3] / (oklch[4] ? 100 / 0.4 : 1);
		const h = +oklch[5];
		if ([l, c, h].some(Number.isNaN)) return null;
		return oklchToRgb(Math.min(l, 1), c, h).rgb;
	}

	return null;
}

export function hexToRgb(hex: string): RGB | null {
	const m = hex.match(/^#([0-9a-f]{6})$/i);
	if (!m) return null;
	return { r: parseInt(m[1].slice(0,2),16), g: parseInt(m[1].slice(2,4),16), b: parseInt(m[1].slice(4,6),16) };
}

export function hslToRgb(h: number, s: number, l: number): RGB {
	const a = s * Math.min(l, 1 - l);
	const f = (n: number) => {
		const k = (n + h / 30) % 12;
		return l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
	};
	return { r: Math.round(f(0)*255), g: Math.round(f(8)*255), b: Math.round(f(4)*255) };
}

export function hsvToRgb(h: number, s: number, v: number): RGB {
	let r = 0, g = 0, b = 0;
	const i = Math.floor(h / 60) % 6;
	const f = h / 60 - Math.floor(h / 60);
	const p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
	if (i === 0) { r=v; g=t; b=p; } else if (i === 1) { r=q; g=v; b=p; }
	else if (i === 2) { r=p; g=v; b=t; } else if (i === 3) { r=p; g=q; b=v; }
	else if (i === 4) { r=t; g=p; b=v; } else { r=v; g=p; b=q; }
	return { r: Math.round(r*255), g: Math.round(g*255), b: Math.round(b*255) };
}

export function cmykToRgb(c: number, m: number, y: number, k: number): RGB {
	return {
		r: Math.round(255 * (1 - c) * (1 - k)),
		g: Math.round(255 * (1 - m) * (1 - k)),
		b: Math.round(255 * (1 - y) * (1 - k)),
	};
}

export function rgbToHex({ r, g, b }: RGB): string {
	return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

export function rgbToHsl({ r, g, b }: RGB): { h: number; s: number; l: number } {
	r /= 255; g /= 255; b /= 255;
	const max = Math.max(r, g, b), min = Math.min(r, g, b);
	let h = 0, s = 0;
	const l = (max + min) / 2;
	if (max !== min) {
		const d = max - min;
		s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
		if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
		else if (max === g) h = ((b - r) / d + 2) / 6;
		else h = ((r - g) / d + 4) / 6;
	}
	return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function rgbToHsv({ r, g, b }: RGB): { h: number; s: number; v: number } {
	r /= 255; g /= 255; b /= 255;
	const max = Math.max(r, g, b), min = Math.min(r, g, b);
	const v = max, d = max - min;
	const s = max === 0 ? 0 : d / max;
	let h = 0;
	if (max !== min) {
		if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
		else if (max === g) h = ((b - r) / d + 2) / 6;
		else h = ((r - g) / d + 4) / 6;
	}
	return { h: Math.round(h * 360), s: Math.round(s * 100), v: Math.round(v * 100) };
}

export function rgbToCmyk({ r, g, b }: RGB): { c: number; m: number; y: number; k: number } {
	const rr = r / 255, gg = g / 255, bb = b / 255;
	const k = 1 - Math.max(rr, gg, bb);
	if (k === 1) return { c: 0, m: 0, y: 0, k: 100 };
	return {
		c: Math.round((1 - rr - k) / (1 - k) * 100),
		m: Math.round((1 - gg - k) / (1 - k) * 100),
		y: Math.round((1 - bb - k) / (1 - k) * 100),
		k: Math.round(k * 100),
	};
}

export function convertColor(input: string): ColorData | null {
	const rgb = parseToRgb(input);
	if (!rgb) return null;
	const hsl = rgbToHsl(rgb);
	const hsv = rgbToHsv(rgb);
	const cmyk = rgbToCmyk(rgb);
	return {
		hex: rgbToHex(rgb),
		rgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
		hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
		hsv: `hsv(${hsv.h}, ${hsv.s}%, ${hsv.v}%)`,
		cmyk: `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`,
		oklch: formatOklch(rgbToOklch(rgb)),
	};
}

// ── OKLCH (Björn Ottosson, sRGB-Gamut) ──────────────────────────────────
export interface Oklch { l: number; c: number; h: number; }

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const fromLinear = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);

export function rgbToOklch({ r, g, b }: RGB): Oklch {
	const lr = toLinear(r / 255), lg = toLinear(g / 255), lb = toLinear(b / 255);
	const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
	const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
	const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
	const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
	const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
	const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
	const c = Math.hypot(A, B);
	// Bei Grautönen ist der Farbton reines Rauschen → 0
	const h = c < 1e-4 ? 0 : ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360;
	return { l: L, c: c < 1e-4 ? 0 : c, h };
}

/** Lineare sRGB-Kanäle (können außerhalb von 0..1 liegen). */
function oklchToLinear(l: number, c: number, h: number): [number, number, number] {
	const A = c * Math.cos((h * Math.PI) / 180), B = c * Math.sin((h * Math.PI) / 180);
	const lp = Math.pow(l + 0.3963377774 * A + 0.2158037573 * B, 3);
	const mp = Math.pow(l - 0.1055613458 * A - 0.0638541728 * B, 3);
	const sp = Math.pow(l - 0.0894841775 * A - 1.291485548 * B, 3);
	return [
		4.0767416621 * lp - 3.3077115913 * mp + 0.2309699292 * sp,
		-1.2684380046 * lp + 2.6097574011 * mp - 0.3413193965 * sp,
		-0.0041960863 * lp - 0.7034186147 * mp + 1.707614701 * sp,
	];
}

const inGamut = (rgb: number[]) => rgb.every(v => v >= -1e-6 && v <= 1 + 1e-6);

/**
 * OKLCH → sRGB. Liegt die Farbe außerhalb von sRGB, wird nur C verringert
 * (L und H bleiben), nicht der RGB-Wert abgeschnitten.
 * `oklch` ist der tatsächlich verwendete Wert (nach der Gamut-Anpassung).
 */
export function oklchToRgb(l: number, c: number, h: number): { rgb: RGB; oklch: Oklch } {
	l = Math.min(Math.max(l, 0), 1);
	c = Math.max(c, 0);
	if (!inGamut(oklchToLinear(l, c, h))) {
		let lo = 0, hi = c;
		for (let i = 0; i < 40; i++) {
			const mid = (lo + hi) / 2;
			if (inGamut(oklchToLinear(l, mid, h))) lo = mid; else hi = mid;
		}
		c = lo;
	}
	const [r, g, b] = oklchToLinear(l, c, h).map(v => Math.round(Math.min(Math.max(fromLinear(Math.min(Math.max(v, 0), 1)), 0), 1) * 255));
	return { rgb: { r, g, b }, oklch: { l, c, h } };
}

/** CSS-Schreibweise, z. B. `oklch(.520 .196 24)`. */
export function formatOklch({ l, c, h }: Oklch): string {
	const num = (v: number, d: number) => {
		const t = v.toFixed(d);
		return +t === 0 ? '0' : t.replace(/^0\./, '.');
	};
	return `oklch(${num(l, 3)} ${num(c, 3)} ${c < 5e-4 ? 0 : +h.toFixed(1)})`;
}

// ── Farbskala ───────────────────────────────────────────────────────────
export const SCALE_STAGES = [
	{ name: '50',  l: 0.97, c: 0.012, usage: 'Large surfaces' },
	{ name: '100', l: 0.93, c: 0.03,  usage: 'Active items, notice boxes' },
	{ name: '300', l: 0.82, c: 0.07,  usage: 'Decorative lines' },
	{ name: '500', l: 0.62, c: 0.11,  usage: 'Borders of input fields, icons' },
	{ name: '600', l: 0.52, c: 0.11,  usage: 'Buttons with white text, links' },
	{ name: '700', l: 0.43, c: 0.09,  usage: 'Hover of 600, text on 100' },
	{ name: '900', l: 0.28, c: 0.05,  usage: 'Headings, text on colored surfaces' },
] as const;

export const SCALE_MAX_INTENSITY = 1.7;
const BOOSTED = new Set(['500', '600', '700']);

export interface ScaleStep {
	name: string;
	hex: string;
	oklch: string;
	usage: string;
	/** Kontrast zu Weiß */
	contrastWhite: number;
	/** Kontrast zu Stufe 900 (bei 900 selbst null) */
	contrast900: number | null;
}

export interface ColorScale {
	brand: ScaleStep;
	steps: ScaleStep[];
	hue: number;
	intensity: number;
}

/** Startwert für „Kraft“: C der Markenfarbe / .11, begrenzt auf 0 bis 1.7. */
export function defaultIntensity(input: string): number | null {
	const rgb = parseToRgb(input);
	if (!rgb) return null;
	return Math.round(Math.min(Math.max(rgbToOklch(rgb).c / 0.11, 0), SCALE_MAX_INTENSITY) * 100) / 100;
}

const ratio = (a: string, b: string) => checkContrast(a, b)?.ratio ?? 0;

/** Die sieben Stufen für einen Farbton; C wird bei Bedarf bis in den sRGB-Gamut verringert. */
export function scaleStages(hue: number, intensity: number) {
	return SCALE_STAGES.map(st => {
		const factor = intensity < 1 || BOOSTED.has(st.name) ? intensity : 1;
		const { rgb, oklch } = oklchToRgb(st.l, st.c * factor, hue);
		return { st, hex: rgbToHex(rgb), oklch, rgb };
	});
}

export function buildColorScale(input: string, intensity?: number): ColorScale | null {
	const rgb = parseToRgb(input);
	if (!rgb) return null;
	const brand = rgbToOklch(rgb);
	const k = Math.min(Math.max(intensity ?? defaultIntensity(input) ?? 1, 0), SCALE_MAX_INTENSITY);

	const built = scaleStages(brand.h, k);
	const dark = built[built.length - 1].hex;
	const toStep = (name: string, hex: string, o: Oklch, usage: string): ScaleStep => ({
		name, hex, usage,
		oklch: formatOklch(o),
		contrastWhite: ratio(hex, '#ffffff'),
		contrast900: name === '900' ? null : ratio(hex, dark),
	});

	return {
		hue: brand.h,
		intensity: k,
		brand: toStep('brand', rgbToHex(rgb), brand, 'Your input color, unchanged'),
		steps: built.map(b => toStep(b.st.name, b.hex, b.oklch, b.st.usage)),
	};
}

export type ScaleFormat = 'css-hex' | 'css-oklch' | 'sass';

export function colorScaleCode(scale: ColorScale, format: ScaleFormat): string {
	const all = [{ ...scale.brand, name: 'marke' }, ...scale.steps];
	if (format === 'sass') {
		return all.map(s => `$farbe-${s.name}: ${s.hex};`).join('\n') + '\n$primary: $farbe-600;\n';
	}
	const body = all.map(s => `  --farbe-${s.name}: ${format === 'css-hex' ? s.hex : s.oklch};`).join('\n');
	return `:root {\n${body}\n}\n`;
}
