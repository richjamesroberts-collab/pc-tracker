import { slotOf } from '$lib/rules/slots';
import type { UseFx } from '$lib/rules/usable';
import type { ArmorType, Character, Gender } from '$lib/types';

/**
 * The hero on Vitals and PC Equipped: who the character is (race, class, build, skin and hair colours) and what they
 * have on, as what to draw. `hero-draw.ts` stacks the pictures in `static/hero` from this. It doesn't try to be
 * accurate, just to look like them at a glance and show that there's a cloak, a sword, a sack.
 */

/** One piece of gear drawn on the hero. */
export type Layer =
	| 'armor'
	| 'sword'
	| 'bow'
	| 'shield'
	| 'head'
	| 'eyes'
	| 'neck'
	| 'cloak'
	| 'robe'
	| 'hands'
	| 'bracers'
	| 'belt'
	| 'feet'
	| 'ring'
	| 'back'
	| 'pouch'
	| 'sack';

export interface HeroGear {
	layers: Layer[];
	/** The armor worn, for how it's drawn. */
	armor?: Exclude<ArmorType, 'shield'>;
}

export const GENDERS: { key: Gender; label: string }[] = [
	{ key: 'female', label: 'Female' },
	{ key: 'male', label: 'Male' },
	{ key: 'nonbinary', label: 'Nonbinary' }
];

/** Skin (or scales, fur, feathers) colours, in the order the look sheet offers them. */
export const SKIN_TONES = [
	'porcelain', 'peach', 'tan', 'brown', 'deep', 'drow', 'ash', 'grey', 'slate', 'sage', 'green', 'jade', 'olive',
	'red', 'ember', 'copper', 'bronze', 'brass', 'gold', 'tawny', 'fur', 'stone', 'teal', 'sky', 'blue', 'silver',
	'white', 'black'
] as const;
export type SkinTone = (typeof SKIN_TONES)[number];

export const HAIR_TONES = ['brown', 'black', 'blonde', 'red', 'white', 'grey', 'blue', 'purple', 'green', 'pink', 'flame'] as const;
export type HairTone = (typeof HAIR_TONES)[number];

/** Which figure is drawn: feminine or masculine. */
export type Build = 'f' | 'm';
export const BUILDS: { key: Build; label: string }[] = [
	{ key: 'f', label: 'Feminine' },
	{ key: 'm', label: 'Masculine' }
];

/** How a race looks. Height is either full or `short` (Small races, dwarves). */
export interface RaceLook {
	skin: SkinTone;
	hair: HairTone;
	/** Its pictures, `static/hero/races/<art>.<build>`; a human has none and is drawn with the plain body. */
	art?: string;
	short?: boolean;
	/** Animal legs: clothes and armor stop above them, and boots don't show. */
	legs?: 'goat' | 'horse';
	halo?: boolean;
	/** Scaled or furred (`fur`), or feathered, so the colours paint more than skin and hair. */
	coat?: 'fur' | 'feathers';
}

const HUMAN: RaceLook = { skin: 'peach', hair: 'brown' };
const ELF: RaceLook = { art: 'elf', skin: 'porcelain', hair: 'blonde' };
const DRAGON_SCALES: Record<string, SkinTone> = {
	black: 'black', blue: 'blue', brass: 'brass', bronze: 'bronze', copper: 'copper',
	gold: 'gold', green: 'green', red: 'red', silver: 'silver', white: 'white'
};

/** Looks by race key (VGM races share the MPMM one: `tabaxi-vgm` looks like `tabaxi`), then by subrace. */
export const RACE_LOOKS: Record<string, RaceLook & { subraces?: Record<string, Partial<RaceLook>> }> = {
	dragonborn: {
		art: 'dragonborn',
		skin: 'brass',
		hair: 'brown',
		coat: 'fur',
		subraces: Object.fromEntries(Object.entries(DRAGON_SCALES).map(([k, skin]) => [k, { skin }]))
	},
	dwarf: { art: 'dwarf', skin: 'tan', hair: 'red', short: true, subraces: { hill: { hair: 'brown' } } },
	elf: { ...ELF, subraces: { wood: { skin: 'tan', hair: 'brown' }, drow: { skin: 'drow', hair: 'white' } } },
	gnome: { art: 'gnome', skin: 'peach', hair: 'red', short: true, subraces: { forest: { hair: 'brown' } } },
	'half-elf': { art: 'halfelf', skin: 'peach', hair: 'brown' },
	'half-orc': { art: 'orc', skin: 'sage', hair: 'black' },
	halfling: { art: 'halfling', skin: 'peach', hair: 'brown', short: true },
	human: HUMAN,
	tiefling: { art: 'tiefling', skin: 'red', hair: 'purple' },
	'custom-lineage': HUMAN,
	aarakocra: { art: 'aarakocra', skin: 'copper', hair: 'red', coat: 'feathers' },
	aasimar: { art: 'aasimar', skin: 'porcelain', hair: 'white', halo: true, subraces: { fallen: { hair: 'black', halo: false } } },
	bugbear: { art: 'bugbear', skin: 'fur', hair: 'brown', coat: 'fur' },
	centaur: { art: 'centaur', skin: 'tan', hair: 'brown', legs: 'horse' },
	changeling: { art: 'changeling', skin: 'ash', hair: 'white' },
	'deep-gnome': { art: 'deepgnome', skin: 'grey', hair: 'grey', short: true },
	duergar: { art: 'duergar', skin: 'grey', hair: 'grey', short: true },
	eladrin: { ...ELF, hair: 'red' },
	fairy: { art: 'fairy', skin: 'peach', hair: 'pink', short: true },
	firbolg: { art: 'firbolg', skin: 'slate', hair: 'red' },
	genasi: {
		art: 'watergen',
		skin: 'teal',
		hair: 'blue',
		subraces: {
			air: { art: 'airgen', skin: 'sky', hair: 'white' },
			earth: { art: 'earthgen', skin: 'stone', hair: 'black' },
			fire: { art: 'firegen', skin: 'red', hair: 'flame' },
			water: {}
		}
	},
	githyanki: { art: 'gith', skin: 'olive', hair: 'black' },
	githzerai: { art: 'gith', skin: 'olive', hair: 'black' },
	goblin: { art: 'goblin', skin: 'olive', hair: 'black', short: true },
	goliath: { art: 'goliath', skin: 'grey', hair: 'black' },
	harengon: { art: 'harengon', skin: 'tawny', hair: 'brown', short: true, coat: 'fur' },
	hobgoblin: { art: 'hobgoblin', skin: 'ember', hair: 'black' },
	kenku: { art: 'kenku', skin: 'black', hair: 'black', coat: 'feathers' },
	kobold: { art: 'kobold', skin: 'copper', hair: 'brown', short: true, coat: 'fur' },
	lizardfolk: { art: 'lizardfolk', skin: 'green', hair: 'green', coat: 'fur' },
	minotaur: { art: 'minotaur', skin: 'fur', hair: 'brown', coat: 'fur' },
	orc: { art: 'orc', skin: 'green', hair: 'black' },
	satyr: { art: 'satyr', skin: 'tan', hair: 'brown', legs: 'goat' },
	'sea-elf': { art: 'fin', skin: 'teal', hair: 'blue' },
	'shadar-kai': { ...ELF, skin: 'ash', hair: 'black' },
	shifter: { art: 'shifter', skin: 'tan', hair: 'brown' },
	tabaxi: { art: 'tabaxi', skin: 'tawny', hair: 'black', coat: 'fur' },
	tortle: { art: 'tortle', skin: 'jade', hair: 'green', coat: 'fur' },
	triton: { art: 'fin', skin: 'blue', hair: 'blue' },
	'yuan-ti': { art: 'yuanti', skin: 'olive', hair: 'black' },
	'yuan-ti-pureblood': { art: 'yuanti', skin: 'olive', hair: 'black' }
};

/** Classes with an outfit, a tabard colour (`--color-px-tabard-<class>`) and an emblem; any other dresses as a fighter. */
export const OUTFITS = [
	'artificer', 'barbarian', 'bard', 'cleric', 'druid', 'fighter', 'monk', 'paladin', 'ranger', 'rogue', 'sorcerer',
	'warlock', 'wizard'
];

export interface HeroLook {
	race: RaceLook;
	/** One of `OUTFITS`. */
	outfit: string;
	build: Build;
	skin: SkinTone;
	hair: HairTone;
}

/** The plain hero: a human in a fighter's clothes. */
export const PLAIN_LOOK: HeroLook = { race: HUMAN, outfit: 'fighter', build: 'f', skin: HUMAN.skin, hair: HUMAN.hair };

/** How a race (and subrace) looks: the plain human for none or one we don't know. */
export function raceLook(raceKey?: string, subraceKey?: string): RaceLook {
	const def = raceKey ? (RACE_LOOKS[raceKey] ?? RACE_LOOKS[raceKey.replace(/-vgm$/, '')]) : undefined;
	if (!def) return HUMAN;
	const { subraces, ...look } = def;
	return { ...look, ...(subraceKey ? subraces?.[subraceKey] : undefined) };
}

/** The figure to draw: a man's or woman's goes by gender, anyone else picks (`look.build`). */
export const heroBuild = (c: Pick<Character, 'gender' | 'look'>): Build =>
	c.gender === 'male' ? 'm' : c.gender === 'female' ? 'f' : (c.look?.build ?? 'f');

const isTone = <T extends string>(list: readonly T[], v: unknown): v is T => list.includes(v as T);

/** How the character looks: race, class and build, with the player's own skin and hair colours over the race's. */
export function heroLook(c: Pick<Character, 'raceKey' | 'subraceKey' | 'classKey' | 'gender' | 'look'>): HeroLook {
	const race = raceLook(c.raceKey, c.subraceKey);
	return {
		race,
		outfit: OUTFITS.includes(c.classKey) ? c.classKey : 'fighter',
		build: heroBuild(c),
		skin: isTone(SKIN_TONES, c.look?.skin) ? c.look.skin : race.skin,
		hair: isTone(HAIR_TONES, c.look?.hair) ? c.look.hair : race.hair
	};
}

/** Equipped containers by what they're called: a backpack on the back, a pouch on the belt, a sack over the shoulder. */
const CONTAINERS: [Layer, RegExp][] = [
	['back', /backpack|haversack|bag of holding|explorer/i],
	['pouch', /pouch|purse/i],
	['sack', /\bsack\b|\bbag\b/i]
];

/** What to draw for what the character has equipped and worn (not what's in a stash). */
export function heroGear(c: Pick<Character, 'items'>): HeroGear {
	const on = (c.items ?? []).filter((i) => i.equipped && !i.stash);
	const layers = new Set<Layer>();
	const armor = on.find((i) => i.armor && i.armor.type !== 'shield')?.armor?.type as HeroGear['armor'];
	if (armor) layers.add('armor');
	if (on.some((i) => i.armor?.type === 'shield')) layers.add('shield');
	if (on.some((i) => i.weapon && !i.weapon.ranged)) layers.add('sword');
	if (on.some((i) => i.weapon?.ranged)) layers.add('bow');
	for (const i of on) {
		const slot = slotOf(i);
		if (slot) layers.add(slot);
		if (i.container) {
			const kind = CONTAINERS.find(([, re]) => re.test(i.name))?.[0];
			if (kind) layers.add(kind);
		}
	}
	return { layers: [...layers], ...(armor ? { armor } : {}) };
}

/** What the hero acts out: being hit, healing, a melee swing, a shot, a cast, using something, resting. */
export type HeroPose = 'hit' | 'heal' | 'temp' | 'swing' | 'shoot' | 'cast' | 'use' | 'rest';

/** The moment the hero is acting out; `n` starts the animation over. */
export interface HeroAct {
	pose: HeroPose;
	/** A colour token, the same one the animation on the card uses. */
	tint: string;
	n: number;
}

const POSE_TINT: Record<HeroPose, string> = {
	hit: '--color-hit',
	heal: '--color-heal',
	temp: '--color-accent',
	swing: '--color-px-steel-dk',
	shoot: '--color-px-steel-dk',
	cast: '--color-lair',
	use: '--color-px-gold',
	rest: '--color-accent'
};

/** A feature, item or spell's kind as a colour, matching `UseFx.svelte`. */
const FX_TINT: Record<UseFx, string> = {
	fire: '--color-warning',
	lightning: '--color-accent',
	frost: '--color-accent',
	poison: '--color-hp-high',
	radiant: '--color-warning',
	necrotic: '--color-lair',
	heal: '--color-heal',
	light: '--color-warning',
	force: '--color-accent',
	vanish: '--color-lair',
	summon: '--color-lair',
	music: '--color-lair',
	wind: '--color-text-muted',
	strike: '--color-cond-ink',
	scroll: '--color-px-gold',
	arcane: '--color-lair',
	gear: '--color-px-steel'
};

export const heroTint = (pose: HeroPose, fx?: UseFx) => (fx ? FX_TINT[fx] : POSE_TINT[pose]);
