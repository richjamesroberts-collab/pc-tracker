// @ts-expect-error the project has no Node types
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import art from '$lib/data/hero-art.json';
import { CLASSES } from '$lib/data/classes';
import { listArt } from '../../scripts/hero-art.mjs';
import { drawHero, folderImages, gearImages, heroFolders, heroImages } from './hero-draw';
import { HAIR_TONES, OUTFITS, PLAIN_LOOK, RACE_LOOKS, SKIN_TONES, heroLook, type HeroGear, type HeroLook, type Layer } from './sprite';

const ALL: Layer[] = ['armor', 'sword', 'bow', 'shield', 'head', 'eyes', 'neck', 'cloak', 'robe', 'hands', 'bracers', 'belt', 'feet', 'ring', 'back', 'pouch', 'sack'];
const ARMOR = [undefined, 'light', 'medium', 'heavy'] as const;
const pictures = new Set(Object.keys(art.files).flatMap(folderImages));

/** A canvas that only notes the pictures drawn on it. */
function paint(gear: HeroGear, look: HeroLook) {
	const asked = new Set<string>();
	const tokens = new Set<string>();
	const ctx = () =>
		new Proxy({} as Record<string, unknown>, {
			get: (t, k: string) => (k === 'canvas' ? {} : (t[k] ?? (() => {}))),
			set: (t, k: string, v) => ((t[k] = v), true)
		}) as unknown as CanvasRenderingContext2D;
	drawHero(ctx(), gear, look, {
		image: (src) => (asked.add(src), pictures.has(src) ? ({} as CanvasImageSource) : undefined),
		layer: ctx,
		colour: (t) => (tokens.add(t), '#000')
	});
	return { asked: [...asked].filter((s) => pictures.has(s)), tokens };
}

const looks = Object.entries(RACE_LOOKS).flatMap(([raceKey, def]) =>
	[undefined, ...Object.keys(def.subraces ?? {})].flatMap((subraceKey) =>
		(['male', 'female'] as const).map((gender) => heroLook({ classKey: 'fighter', raceKey, subraceKey, gender }))
	)
);

describe('the artwork', () => {
	it('matches its list (run `npm run hero` after changing a picture)', () => {
		expect(listArt()).toEqual(art);
	});

	it('has every race, class and emblem', () => {
		for (const look of looks) for (const f of heroFolders(look)) expect(folderImages(f), f).not.toHaveLength(0);
		for (const { key } of CLASSES) {
			expect(OUTFITS).toContain(key);
			expect(pictures).toContain(`emblems/${key}`);
		}
	});

	it('has a picture for every piece of gear', () => {
		for (const look of looks) for (const armor of ARMOR.slice(1)) for (const src of gearImages({ layers: ALL, armor }, look)) expect(pictures).toContain(src);
	});
});

describe('drawHero', () => {
	it('only draws pictures that were loaded for it, and that are kept for offline', () => {
		for (const race of looks)
			for (const outfit of OUTFITS)
				for (const armor of ARMOR)
					for (const layers of [[], ALL, ALL.filter((l) => l !== 'robe'), ALL.filter((l) => l !== 'head' && l !== 'feet')] as Layer[][]) {
						const look = { ...race, outfit };
						const gear = { layers: layers.filter((l) => l !== 'armor' || armor), armor: layers.includes('armor') ? armor : undefined };
						const loaded = new Set(heroImages(gear, look));
						const kept = new Set(heroFolders(look).flatMap(folderImages));
						const missing = paint(gear, look).asked.filter((s) => !loaded.has(s) || !kept.has(s));
						if (missing.length) expect.fail(`${look.race.art} ${outfit} ${armor}: ${missing}`);
					}
	});

	it('draws gear only when it is on', () => {
		expect(paint({ layers: [] }, PLAIN_LOOK).asked).not.toContain('tf/sword');
		expect(paint({ layers: ['sword'] }, PLAIN_LOOK).asked).toContain('tf/sword');
	});

	it('shows no boots on hooves', () => {
		const at = (raceKey: string) => paint({ layers: ['feet'] }, heroLook({ classKey: 'fighter', raceKey })).asked;
		expect(at('elf')).toContain('tf/boots');
		expect(at('centaur')).not.toContain('tf/boots');
	});

	it('has a colour token for every tone', () => {
		const css: string = readFileSync('src/app.css', 'utf8');
		const tones = [...SKIN_TONES.map((t) => `skin-${t}`), ...HAIR_TONES.map((t) => `hair-${t}`), ...OUTFITS.map((o) => `tabard-${o}`), 'outline', 'halo', 'flash'];
		for (const t of tones) expect(css, t).toContain(`--color-px-${t}:`);
	});
});
