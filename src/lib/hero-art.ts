import { asset } from '$app/paths';
import art from '$lib/data/hero-art.json';
import { HERO_H, HERO_W, drawHero, folderImages, heroFolders, heroImages } from '$lib/hero-draw';
import type { HeroGear, HeroLook } from '$lib/sprite';

/**
 * Loads the hero's pictures, and keeps the ones this phone's characters need in a cache of their own. The whole set
 * is about 9 MB, so unlike the rest of the app the service worker doesn't save all of it.
 */
/** Also in `service-worker.ts`. */
const CACHE = 'pc-tracker-hero';

const url = (src: string) => `${asset(`/hero/${src}.webp`)}?v=${art.version}`;

const loaded = new Map<string, Promise<HTMLImageElement>>();

function load(src: string): Promise<HTMLImageElement> {
	let p = loaded.get(src);
	if (!p) {
		const im = new Image();
		im.src = url(src);
		p = im.decode().then(() => im);
		// Ask again next time, in case the signal is back.
		p.catch(() => loaded.delete(src));
		loaded.set(src, p);
	}
	return p;
}

function canvas(): CanvasRenderingContext2D {
	const el = document.createElement('canvas');
	el.width = HERO_W;
	el.height = HERO_H;
	return el.getContext('2d')!;
}

const colour = (token: string) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${token}`).trim();

/** The hero, drawn on a canvas of its own. Rejects if a picture can't be loaded. */
export async function paintHero(gear: HeroGear, look: HeroLook): Promise<HTMLCanvasElement> {
	const images = new Map(await Promise.all(heroImages(gear, look).map(async (src) => [src, await load(src)] as const)));
	const c = canvas();
	drawHero(c, gear, look, { image: (src) => images.get(src), layer: canvas, colour: (t) => colour(`px-${t}`) });
	return c.canvas;
}

/** The shape of some pictures in one colour, a token's name after `--color-`. */
export function silhouette(pictures: CanvasImageSource[], token: string): HTMLCanvasElement {
	const c = canvas();
	for (const p of pictures) c.drawImage(p, 0, 0);
	c.globalCompositeOperation = 'source-in';
	c.fillStyle = colour(token);
	c.fillRect(0, 0, HERO_W, HERO_H);
	return c.canvas;
}

export const loadAll = (srcs: string[]) => Promise.all(srcs.map(load));

const kept = new Set<string>();

/** Save everything these characters could wear, so the hero still changes clothes with no signal. */
export async function keepHeroArt(looks: HeroLook[]): Promise<void> {
	// Not there over plain http (the dev server on the LAN).
	if (!('caches' in globalThis)) return;
	const folders = [...new Set(looks.flatMap(heroFolders))].filter((f) => !kept.has(f));
	if (!folders.length) return;
	folders.forEach((f) => kept.add(f));
	try {
		const cache = await caches.open(CACHE);
		const have = await cache.keys();
		const saved = new Set(have.map((r) => r.url));
		const missing = folders
			.flatMap(folderImages)
			.map((src) => new URL(url(src), location.href).href)
			.filter((u) => !saved.has(u));
		await cache.addAll(missing);
		// Pictures from before an update, now there are new ones.
		await Promise.all(have.filter((r) => new URL(r.url).searchParams.get('v') !== art.version).map((r) => cache.delete(r)));
	} catch {
		// No signal: try again the next time the hero is drawn.
		folders.forEach((f) => kept.delete(f));
	}
}
