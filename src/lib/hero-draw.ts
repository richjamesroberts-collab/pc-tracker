import art from '$lib/data/hero-art.json';
import type { Build, HeroGear, HeroLook, Layer } from '$lib/sprite';

/**
 * Draws the hero by stacking pictures from `static/hero`, all the same size and lined up with each other: the body,
 * the class's clothes, armor, then what's worn and held. Skin, hair and tabards are white-lit shading, multiplied by
 * the colour they should be. A picture is named by folder and file: `tf/plate`, `races/elf.f/body`, `emblems/cleric`.
 */
export const HERO_W = 436;
export const HERO_H = 720;

type Body = `${'t' | 's'}${Build}`;

/** Where things sit on each body, as fractions of the picture: the emblem (x, y, size), each gown's hem, the halo. */
const BODIES: Record<Body, { emblem: [number, number, number]; hem: Record<string, number>; halo: number }> = {
	tf: { emblem: [0.4993, 0.3678, 0.2069], hem: { monk: 0.852, wizard: 0.893, warlock: 0.885, mrobe: 0.9 }, halo: 0.045 },
	tm: { emblem: [0.4997, 0.3573, 0.2299], hem: { monk: 0.852, wizard: 0.905, warlock: 0.885, mrobe: 0.912 }, halo: 0.065 },
	sf: { emblem: [0.4993, 0.5585, 0.2069], hem: { monk: 0.885, wizard: 0.885, warlock: 0.885, mrobe: 0.9 }, halo: 0.24 },
	sm: { emblem: [0.5003, 0.4907, 0.2632], hem: { monk: 0.87, wizard: 0.885, warlock: 0.885, mrobe: 0.9 }, halo: 0.175 }
};

/** Where clothes end on animal legs. */
const LEG_CUT = { horse: { f: 0.4731, m: 0.4676 }, goat: { f: 0.7121, m: 0.7121 } };

/** Outfits long enough to hang over boots. */
const GOWNS = ['wizard', 'warlock', 'monk'];

const FILES: Record<string, string[]> = art.files;
const exists = (src: string) => {
	const at = src.lastIndexOf('/');
	return !!FILES[src.slice(0, at)]?.includes(src.slice(at + 1));
};

export const heroBody = (look: HeroLook): Body => `${look.race.short ? 's' : 't'}${look.build}`;
/** How far down the picture the top of the head is. */
export const headTop = (look: HeroLook) => BODIES[heroBody(look)].halo;
const raceFolder = (look: HeroLook) => (look.race.art ? `races/${look.race.art}.${look.build}` : null);

/** Everything this character could need as their gear changes, to keep on the phone for when there's no signal. */
export function heroFolders(look: HeroLook): string[] {
	const race = raceFolder(look);
	return [heroBody(look), ...(race ? [race] : []), 'emblems'];
}
export const folderImages = (folder: string) => (FILES[folder] ?? []).map((f) => `${folder}/${f}`);

const ARMOR_ART = { heavy: ['plate', 'tabard'], medium: ['medium'], light: ['light'] };
const GEAR_ART: Record<Exclude<Layer, 'armor'>, string[]> = {
	sword: ['sword', 'fist'],
	bow: ['bow-back'],
	shield: ['shield'],
	head: ['helm', 'hide-helm'],
	eyes: ['goggles'],
	neck: ['amulet'],
	cloak: ['cloak-back', 'cloak-front'],
	robe: ['mrobe', 'hide-mrobe'],
	hands: ['gaunt'],
	bracers: ['bracers'],
	belt: ['belt'],
	feet: ['boots', 'hide-boots', 'hide-boots-near'],
	ring: ['ring'],
	back: ['pack-back', 'pack-front'],
	pouch: ['pouch'],
	sack: ['sack-back']
};

/** The pictures of some gear itself, for the flash when it goes on. */
export function gearImages(gear: HeroGear, look: HeroLook, layers: Layer[] = gear.layers): string[] {
	const body = heroBody(look);
	return layers
		.flatMap((l) => (l === 'armor' ? (gear.armor ? ARMOR_ART[gear.armor] : []) : GEAR_ART[l]))
		.filter((n) => !n.startsWith('hide-') && n !== 'fist')
		.map((n) => `${body}/${n}`);
}

/** Every picture `drawHero` may ask for, to load before drawing. */
export function heroImages(gear: HeroGear, look: HeroLook): string[] {
	const body = heroBody(look);
	const cls = look.outfit;
	const names = [
		...(raceFolder(look) ? [] : ['body', 'skin', 'hair']),
		...[cls, `hide-${cls}`, `skin-${cls}`, 'hide-plate'],
		...(cls === 'wizard' ? ['what'] : []),
		...gear.layers.flatMap((l) => (l === 'armor' ? (gear.armor ? ARMOR_ART[gear.armor] : []) : GEAR_ART[l]))
	].map((n) => `${body}/${n}`);
	const race = raceFolder(look);
	return [...new Set([...names, ...(race ? folderImages(race) : []), ...(gear.armor === 'heavy' ? [`emblems/${cls}`] : [])])].filter(exists);
}

export interface HeroPaint {
	/** A loaded picture, or undefined for one that isn't in `static/hero`. */
	image: (src: string) => CanvasImageSource | undefined;
	/** An empty canvas the size of the hero, to work on. */
	layer: () => CanvasRenderingContext2D;
	/** A colour token's value, by its name after `--color-px-`. */
	colour: (token: string) => string;
}

export function drawHero(c: CanvasRenderingContext2D, gear: HeroGear, look: HeroLook, { image, layer, colour }: HeroPaint): void {
	const w = HERO_W;
	const h = HERO_H;
	const key = heroBody(look);
	const at = BODIES[key];
	const race = raceFolder(look);
	const cls = look.outfit;
	const legs = look.race.legs;
	const cut = legs ? LEG_CUT[legs][look.build] : 1;

	const own = (n: string) => image(`${key}/${n}`);
	const figure = (n: string) => image(`${race ?? key}/${n}`);
	const on = (l: Layer) => gear.layers.includes(l);

	const stamp = (x: CanvasRenderingContext2D, im: CanvasImageSource | undefined, how: GlobalCompositeOperation = 'source-over', dy = 0) => {
		if (!im) return;
		x.globalCompositeOperation = how;
		x.drawImage(im, 0, dy);
		x.globalCompositeOperation = 'source-over';
	};
	const put = (n: string) => stamp(c, own(n));
	/** White-lit shading in a colour, ink and all. */
	const dye = (im: CanvasImageSource | undefined, tone: string) => {
		const t = layer();
		if (!im) return t.canvas;
		stamp(t, im);
		t.globalCompositeOperation = 'multiply';
		t.fillStyle = colour(tone);
		t.fillRect(0, 0, w, h);
		stamp(t, im, 'destination-in');
		return t.canvas;
	};

	const base = layer();
	stamp(base, figure('body'));
	stamp(base, dye(figure('skin'), `skin-${look.skin}`));
	stamp(base, dye(figure('hair'), `hair-${look.hair}`));
	/** The figure, only inside (or outside) a mask. */
	const masked = (mask: CanvasImageSource | undefined, inside = true) => {
		const t = layer();
		if (!mask && inside) return t;
		stamp(t, base.canvas);
		stamp(t, mask, inside ? 'destination-in' : 'destination-out');
		return t;
	};

	const plate = gear.armor === 'heavy';
	const robe = on('robe');
	const boots = on('feet') && !legs;
	const gown = robe ? 'mrobe' : !plate && GOWNS.includes(cls) && !(legs && cls === 'monk') ? cls : null;
	const hat = cls === 'wizard';

	/** On animal legs, clothes and armor stop where the legs start; sleeves stay. */
	const trim = (x: CanvasRenderingContext2D) => {
		if (legs === 'goat') x.clearRect(0, h * (gown ? at.hem[gown] : cut), w, h);
		else if (legs === 'horse') {
			x.clearRect(w * 0.333, h * cut, w * 0.342, h);
			x.clearRect(0, h * 0.602, w, h);
		}
		return x.canvas;
	};
	const wear = (n: string) => {
		const t = layer();
		stamp(t, own(n));
		stamp(c, trim(t));
	};
	/** Hair, ears and horns that don't fit under a helmet or hat. */
	const cap = (x: CanvasRenderingContext2D) => {
		if (race && (on('head') || hat)) stamp(x, figure('hide'), 'destination-out', on('head') ? 0 : -h * 0.03);
		else if (on('head')) stamp(x, own('hide-helm'), 'destination-out');
	};

	// Behind the body: wings, tail or shell, then what's slung on the back
	const back = race ? figure('back') : undefined;
	if (back) stamp(c, masked(back).canvas);
	if (on('cloak')) put('cloak-back');
	if (on('sack')) put('sack-back');
	if (on('bow')) put('bow-back');
	if (on('back')) put('pack-back');

	// The body, without what would stick out past the clothes
	const body = masked(back, false);
	body.save();
	if (legs) {
		body.beginPath();
		body.rect(0, 0, w, h * cut);
		body.clip();
	}
	stamp(body, own(`hide-${plate ? 'plate' : robe ? 'mrobe' : cls}`), 'destination-out');
	body.restore();
	cap(body);
	stamp(c, body.canvas);

	// Clothes and armor
	if (plate) wear('plate');
	else if (!robe) {
		const t = layer();
		stamp(t, own(cls));
		if (boots && !gown) stamp(t, own(cls === 'sorcerer' ? 'hide-boots-near' : 'hide-boots'), 'destination-out');
		stamp(c, trim(t));
		const bare = own(`skin-${cls}`);
		if (bare) stamp(c, dye(bare, `skin-${look.skin}`));
	}
	if (robe) wear('mrobe');
	if (boots) {
		c.save();
		if (gown) {
			c.beginPath();
			c.rect(0, h * at.hem[gown], w, h);
			c.clip();
		}
		put('boots');
		c.restore();
	}
	if (gear.armor === 'light') wear('light');
	if (gear.armor === 'medium') wear('medium');
	if (plate && !robe) {
		const t = layer();
		stamp(t, dye(own('tabard'), `tabard-${cls}`));
		stamp(c, trim(t));
		const emblem = image(`emblems/${cls}`);
		const size = w * at.emblem[2] * 0.8;
		if (emblem) c.drawImage(emblem, w * at.emblem[0] - size / 2, h * at.emblem[1] - size / 2, size, size);
	}

	// Worn
	if (on('belt')) put('belt');
	if (on('pouch')) put('pouch');
	if (on('cloak')) put('cloak-front');
	if (on('back')) put('pack-front');
	if (on('neck')) put('amulet');
	// Long hair and beards hang over collars
	if (race) {
		const front = masked(figure('front'));
		cap(front);
		stamp(c, front.canvas);
	}
	if (on('bracers')) put('bracers');
	if (on('hands')) put('gaunt');

	// Held
	if (on('sword')) {
		put('sword');
		stamp(c, masked(own('fist')).canvas);
		if (on('hands')) put('gaunt');
	}
	if (on('ring') && !on('hands')) put('ring');
	if (on('shield')) put('shield');

	if (on('eyes')) put('goggles');
	if (on('head')) put('helm');
	else if (hat) put('what');
	if (look.race.halo && !on('head') && !hat) {
		c.beginPath();
		c.ellipse(w / 2, h * at.halo, w * 0.085, h * 0.012, 0, 0, 7);
		c.lineWidth = h * 0.008;
		c.strokeStyle = colour('outline');
		c.stroke();
		c.lineWidth = h * 0.005;
		c.strokeStyle = colour('halo');
		c.stroke();
	}
}
