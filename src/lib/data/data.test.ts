import { describe, expect, it } from 'vitest';
import spells from './spells.json';
import classesJson from './classes.json';
import racesJson from './races.json';
import itemsJson from './items.json';
import gearJson from './gear.json';
import featsJson from './feats.json';
import optionsJson from './options.json';
import backgroundsJson from './backgrounds.json';
import equipmentJson from './equipment.json';
import beastsJson from './beasts.json';
import { CLASSES } from './classes';
import { RACE_BOOKS, RACES, raceLabel } from './races';
import { RESOURCES } from '../rules/features';
import {
	CUSTOM_BACKGROUND,
	featureGroups,
	fillItemData,
	fillItemDetails,
	ITEM_DATA_VERSION,
	needsItemData,
	channelDivinityOptions,
	resourceFeature,
	gearInventoryItem,
	inventoryItem,
	RARITIES,
	unpack,
	type BackgroundData,
	type ClassContent,
	type ClassOptionData,
	type FeatData,
	type Content,
	type GearItem,
	type MagicItem,
	type RaceContent
} from './content';
import { parseRegain } from '../rules/items';
import { SKILL_KEYS } from '../rules/skills';
import { chosenEntries, KIT_PICKS, newKitChoices, type ClassKit } from '../rules/starting';
import { TOOL_GROUPS, toolChoices, toolSources } from '../rules/tools';
import { OPTION_INFO } from '../rules/levelup';
import raceAbilities from './race-abilities.json';
import { newCharacter } from '$lib/character';
import type { Beast } from '$lib/types';
import { armorClass, maxHp } from '../rules/stats';

const classes = classesJson as Record<string, ClassContent>;
const races = racesJson as RaceContent[];
const items = itemsJson as MagicItem[];
const gear = gearJson as GearItem[];
const gearById = new Map(gear.map((g) => [g.id, g]));

describe('bundled spells', () => {
	it('has every PHB/XGE/TCE spell', () => {
		expect(spells.length).toBeGreaterThanOrEqual(477);
		const sources = new Set(spells.map((s) => s.source));
		expect([...sources].sort()).toEqual(['PHB', 'TCE', 'XGE']);
	});
	it('keeps PHB ids so existing characters still resolve', () => {
		expect(spells.find((s) => s.id === "bigby's hand|phb")?.name).toBe("Bigby's Hand");
		expect(spells.some((s) => s.id === 'toll the dead|xge')).toBe(true);
	});
});

describe('class and race content', () => {
	it('has features for every class and subclass key', () => {
		for (const cls of CLASSES) {
			expect(classes[cls.key]?.features.length, cls.key).toBeGreaterThan(0);
			for (const s of cls.subclasses) expect(classes[cls.key].subclasses[s.key]?.length, `${cls.key}/${s.key}`).toBeGreaterThan(0);
		}
	});
	it('marks TCE optional class features', () => {
		expect(classes.barbarian.features.find((f) => f.name === 'Primal Knowledge')?.optional).toBe(true);
		expect(classes.barbarian.features.find((f) => f.name === 'Rage')?.optional).toBeUndefined();
	});
	it('inlines optional feature rules text', () => {
		const text = classes.fighter.subclasses['battle-master'].map((f) => f.text).join('\n');
		expect(text).toMatch(/• Riposte\. .*reaction/);
	});
	it('drops subclass placeholder rows but keeps the subclass choice', () => {
		const names = classes.barbarian.features.map((f) => f.name.toLowerCase());
		expect(names).toContain('primal path');
		expect(names).not.toContain('path feature');
	});
	it('generates ability score increase and speed traits', () => {
		const trait = (key: string, name: string, sub?: string) => {
			const race = races.find((r) => r.key === key)!;
			const list = sub ? race.subraces.find((s) => s.key === sub)!.traits : race.traits;
			return list.filter((t) => t.name === name);
		};
		expect(trait('dwarf', 'Ability Score Increase')[0].text).toContain('Constitution');
		expect(trait('dwarf', 'Speed')).toHaveLength(1);
		expect(trait('dwarf', 'Speed')[0].text).toContain('25 feet');
		expect(trait('human', 'Speed')[0].text).toContain('30 feet');
		expect(trait('human', 'Ability Score Increase', 'variant')).toHaveLength(1);
	});
	it('every race and subrace key exists in races.json', () => {
		for (const r of RACES) {
			const data = races.find((x) => x.key === r.key);
			expect(data, r.key).toBeDefined();
			for (const s of r.subraces)
				expect(
					data!.subraces.some((x) => x.key === s.key),
					`${r.key}/${s.key}`
				).toBe(true);
		}
	});
	it('labels races', () => {
		expect(raceLabel({ raceKey: 'elf', subraceKey: 'high' })).toBe('High Elf');
		expect(raceLabel({ raceKey: 'dragonborn', subraceKey: 'red' })).toBe('Red Dragonborn');
		expect(raceLabel({ raceKey: 'tiefling' })).toBe('Tiefling');
		expect(raceLabel({})).toBe('');
	});
	it('groups features up to the character level', () => {
		const g = featureGroups({ classes, races } as Content, {
			raceKey: 'dwarf',
			subraceKey: 'hill',
			classKey: 'fighter',
			subclassKey: 'champion',
			level: 3
		});
		expect(g.map((x) => x.title)).toEqual(['Dwarf', 'Hill Dwarf', 'Fighter', 'Champion']);
		expect(g.map((x) => x.kind)).toEqual(['race', 'subrace', 'class', 'subclass']);
		expect(g[2].features.some((f) => f.name === 'Action Surge')).toBe(true);
		expect(g[2].features.some((f) => f.name === 'Extra Attack')).toBe(false);
	});
});

describe('limited-use feature text', () => {
	const content = { classes, races } as Content;
	const text = (key: string) => resourceFeature(content, optionsJson as ClassOptionData[], RESOURCES.find((r) => r.key === key)!);
	it('finds the rules for every counter', () => {
		expect(RESOURCES.filter((def) => !resourceFeature(content, optionsJson as ClassOptionData[], def)?.text.trim()).map((d) => d.key)).toEqual([]);
	});
	it('matches whole features, levelled names and run-in headings', () => {
		expect(text('bardic-inspiration')?.text).toMatch(/^You can inspire others/);
		expect(text('superiority-dice')).toMatchObject({ name: 'Superiority Dice', text: expect.stringMatching(/^You have four superiority dice/) });
		expect(text('superiority-dice')?.text).not.toMatch(/Saving Throws/);
		expect(text('radiant-soul')?.text).toMatch(/radiant/);
		expect(text('hellish-rebuke')?.name).toBe('Infernal Legacy');
		expect(text('cloud-rune')?.name).toBe('Cloud Rune');
	});
	it('keeps a TCE feature\'s own headings and stops at the next feature', () => {
		const psi = text('psionic-energy')!.text;
		expect(psi).toMatch(/Psionic Strike\./);
		expect(psi).not.toMatch(/^Telekinetic Adept\./m);
		const harness = text('paladin-harness-divine-power')!.text;
		expect(harness).toMatch(/^You can expend a use of your Channel Divinity/);
		expect(harness).not.toMatch(/Breaking Your Oath/);
	});
});

describe('Channel Divinity options', () => {
	const options = (classKey: string, subclassKey: string | undefined, level: number) => channelDivinityOptions({ classes, races } as Content, { classKey, subclassKey, level });

	it('gives the domain\'s by level', () => {
		expect(options('cleric', 'peace', 2)).toEqual([{ name: 'Balm of Peace', text: expect.stringContaining('2d6 + your Wisdom modifier') }]);
		expect(options('cleric', 'trickery', 2).map((o) => o.name)).toEqual(['Invoke Duplicity']);
		expect(options('cleric', 'trickery', 6).map((o) => o.name)).toEqual(['Invoke Duplicity', 'Cloak of Shadows']);
		expect(options('cleric', undefined, 2)).toEqual([]);
	});

	it('gives the oath\'s, without the rest of the oath', () => {
		const [devotion] = options('paladin', 'devotion', 3);
		expect(devotion.name).toBe('Oath of Devotion');
		expect(devotion.text).toMatch(/^When you take this oath[^]*Sacred Weapon\.[^]*Turn the Unholy\./);
	});

	it('has some for every domain and oath', () => {
		for (const key of ['cleric', 'paladin'])
			for (const s of CLASSES.find((c) => c.key === key)!.subclasses) expect(options(key, s.key, 3).length, `${key}/${s.key}`).toBeGreaterThan(0);
	});
});

describe('resource owners', () => {
	it('every ResourceDef.owner key exists', () => {
		for (const def of RESOURCES) {
			const { kind, key } = def.owner;
			const [a, b] = key.split('/');
			const label = `${def.key} -> ${kind}:${key}`;
			if (kind === 'class') expect(CLASSES.some((c) => c.key === key), label).toBe(true);
			else if (kind === 'subclass') expect(CLASSES.find((c) => c.key === a)?.subclasses.some((x) => x.key === b), label).toBe(true);
			else if (kind === 'race') expect(RACES.some((r) => r.key === key), label).toBe(true);
			else if (kind === 'option') expect(optionsJson.some((o) => o.id === key), label).toBe(true);
			else expect(RACES.find((r) => r.key === a)?.subraces.some((x) => x.key === b), label).toBe(true);
		}
	});
});

describe('bundled magic items', () => {
	it('has DMG, XGE and TCE magic items with unique ids', () => {
		expect(items.length).toBeGreaterThanOrEqual(500);
		expect([...new Set(items.map((i) => i.source))].sort()).toEqual(['DMG', 'TCE', 'XGE']);
		expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
		for (const i of items) expect(['', ...RARITIES], i.name).toContain(i.rarity);
	});
	it('includes generic variants with their text filled in', () => {
		const weapon = items.find((i) => i.id === '+1 weapon|dmg');
		expect(weapon?.type).toBe('Weapon (any)');
		expect(weapon?.text).toContain('+1 bonus to attack and damage');
		expect(items.find((i) => i.id === 'armor of fire resistance|dmg')?.text).toContain('resistance to fire damage');
		expect(items.find((i) => i.id === 'flame tongue|dmg')?.attunement).toBe('');
	});
	it('has charges and readable dawn regains', () => {
		const wand = items.find((i) => i.id === 'wand of magic missiles|dmg')!;
		expect(wand).toMatchObject({ charges: 7, regain: '1d6 + 1' });
		for (const i of items.filter((x) => x.regain)) expect(parseRegain(i.regain!), i.name).not.toBeNull();
		expect(inventoryItem(wand)).toMatchObject({ ref: wand.id, name: wand.name, charges: { max: 7, used: 0, regain: '1d6 + 1' } });
	});
	it('records who can attune', () => {
		expect(items.find((i) => i.id === 'staff of healing|dmg')?.attunement).toBe('by a bard, cleric, or druid');
		expect(items.find((i) => i.id === 'bag of holding|dmg')?.attunement).toBeUndefined();
	});
});

describe('bundled gear', () => {
	const find = (id: string) => gearById.get(id)!;

	it('has PHB equipment and DMG treasure with unique ids', () => {
		expect(gear.length).toBeGreaterThanOrEqual(250);
		expect(gearById.size).toBe(gear.length);
		expect(new Set(gear.map((g) => g.category))).toEqual(new Set(['weapon', 'armor', 'gear', 'pack', 'tool', 'treasure']));
	});
	it('describes weapons and armor', () => {
		expect(find('longsword|phb')).toMatchObject({ type: 'Martial melee weapon', weight: 3, value: 1500, stats: '1d8 slashing · Versatile (1d10)' });
		expect(find('studded leather armor|phb').stats).toBe('AC 12 + Dex');
		expect(find('chain mail|phb').stats).toBe('AC 16 · Str 13 · Stealth disadvantage');
	});
	it('folds bundles into a default quantity', () => {
		expect(gearById.has('arrows (20)|phb')).toBe(false);
		expect(find('arrow|phb').bundle).toBe(20);
		expect(gearInventoryItem(find('arrow|phb'))).toMatchObject({ kind: 'gear', quantity: 20, name: 'Arrow' });
	});
	it('unpacks equipment packs into their contents', () => {
		const items = unpack(find("explorer's pack|phb"), gearById);
		expect(items.map((i) => [i.name, i.quantity])).toContainEqual(['Torch', 10]);
		expect(items.every((i) => i.kind === 'gear' && i.ref)).toBe(true);
		const burglar = unpack(find("burglar's pack|phb"), gearById);
		expect(burglar.map((i) => [i.name, i.quantity])).toContainEqual(['Ball Bearing', 1000]);
		expect(burglar.find((i) => i.name === '10 feet of string')?.ref).toBeUndefined();
		for (const g of gear) for (const c of g.contents ?? []) if (c.ref) expect(gearById.has(c.ref), `${g.name}: ${c.ref}`).toBe(true);
	});
});

describe('item effects and armor', () => {
	const magicById = new Map(items.map((i) => [i.id, i]));
	it('copies effects and armor onto new inventory entries', () => {
		expect(inventoryItem(magicById.get('headband of intellect|dmg')!).effects).toEqual({ set: { int: 19 } });
		expect(inventoryItem(magicById.get('dwarven plate|dmg')!)).toMatchObject({ armor: { type: 'heavy', ac: 18 }, equipped: false, effects: { ac: 2 } });
		expect(gearInventoryItem(gearById.get('chain mail|phb')!)).toMatchObject({ armor: { type: 'heavy', ac: 16 }, effects: {} });
		expect(magicById.get('manual of gainful exercise|dmg')!.effects).toBeUndefined();
	});
	it('fills in entries added before effects were tracked', () => {
		const old = { ...inventoryItem(magicById.get('ring of protection|dmg')!), effects: undefined };
		const shield = { ...gearInventoryItem(gearById.get('shield|phb')!), effects: undefined, armor: undefined, equipped: undefined };
		const c = { ...newCharacter(), items: [old, shield] };
		expect(fillItemDetails(c, magicById, gearById)).toBe(true);
		expect(c.items[0].effects).toEqual({ ac: 1 });
		expect(c.items[1]).toMatchObject({ armor: { type: 'shield', ac: 2 }, equipped: false, effects: {} });
		expect(fillItemDetails(c, magicById, gearById)).toBe(false);
	});
	it("doesn't change the AC or max HP shown when filling in attuned items", () => {
		const ring = { ...inventoryItem(magicById.get('ring of protection|dmg')!), attuned: true, equipped: true, effects: undefined };
		const amulet = { ...inventoryItem(magicById.get('amulet of health|dmg')!), attuned: true, equipped: true, effects: undefined };
		const c = { ...newCharacter(), level: 4, acAuto: false, acBase: 17, hpBase: 40, items: [ring, amulet] };
		fillItemDetails(c, magicById, gearById);
		expect(armorClass(c).total).toBe(17);
		expect(maxHp(c).total).toBe(40);
		expect(c.acBase).toBe(16);
		c.items[0].attuned = false;
		expect(armorClass(c).total).toBe(16);
	});
	it('gives weapons structured stats, and magic weapons their base weapon and bonus', () => {
		expect(gearById.get('longbow|phb')!.weapon).toEqual({
			base: 'longbow',
			category: 'martial',
			ranged: true,
			damage: '1d8',
			damageType: 'piercing',
			properties: ['ammunition', 'heavy', 'two-handed'],
			range: [150, 600]
		});
		expect(gearById.get('staff|phb')!.weapon?.base).toBe('quarterstaff');
		expect(gearById.get('arrow|phb')!.weapon).toBeUndefined();
		const weapons = gear.filter((g) => g.weapon);
		expect(weapons.length).toBeGreaterThanOrEqual(37);
		for (const g of weapons) expect(g.weapon!.damage === '' || /^\d+(d\d+)?$/.test(g.weapon!.damage), g.name).toBe(true);
		expect(magicById.get('dagger of venom|dmg')).toMatchObject({ weapon: { base: 'dagger' }, effects: { attack: 1, damage: 1 } });
		expect(magicById.get('+2 weapon|dmg')).toMatchObject({ effects: { attack: 2, damage: 2 } });
		expect(magicById.get('+2 weapon|dmg')!.weapon).toBeUndefined();
		expect(gearInventoryItem(gearById.get('longsword|phb')!)).toMatchObject({ weapon: { base: 'longsword' }, equipped: false });
	});
	it('fills in weapon stats and bonuses on entries added before weapons were tracked, once', () => {
		const sword = { ...gearInventoryItem(gearById.get('longsword|phb')!), weapon: undefined, equipped: undefined };
		const venom = { ...inventoryItem(magicById.get('dagger of venom|dmg')!), weapon: undefined, equipped: undefined, effects: {} };
		const c = { ...newCharacter(), items: [sword, venom] };
		expect(needsItemData(c)).toBe(true);
		fillItemData(c, magicById, gearById);
		expect(c.items[0]).toMatchObject({ weapon: { base: 'longsword' }, equipped: false });
		expect(c.items[1]).toMatchObject({ weapon: { base: 'dagger' }, effects: { attack: 1, damage: 1 } });
		expect(c.itemDataVersion).toBe(ITEM_DATA_VERSION);
		expect(needsItemData(c)).toBe(false);
	});
	it('equips containers the character had before equipping, and puts their coins in coin containers', () => {
		const pouch = { ...gearInventoryItem(gearById.get('pouch|phb')!), container: undefined };
		const chest = { ...gearInventoryItem(gearById.get('chest|phb')!), stash: 'hall' };
		const c = { ...newCharacter(), items: [pouch, chest], coins: { cp: 0, sp: 0, ep: 0, gp: 350, pp: 0 }, itemDataVersion: 7 };
		fillItemData(c, magicById, gearById);
		expect(c.items[0]).toMatchObject({ container: { lb: 6 }, equipped: true, coins: { gp: 300 } });
		expect(c.items[1].equipped).toBeUndefined();
		expect(c.coins.gp).toBe(50);
	});
	it('names generic magic weapons already picked as a weapon for it, unless renamed', () => {
		const longsword = gearById.get('longsword|phb')!.weapon!;
		const plus1 = { ...inventoryItem(magicById.get('+1 weapon|dmg')!), weapon: { ...longsword } };
		const named = { ...plus1, id: 'b', name: 'Dawnbringer' };
		const unpicked = { ...inventoryItem(magicById.get('+2 weapon|dmg')!) };
		const c = { ...newCharacter(), items: [plus1, named, unpicked], itemDataVersion: 3 };
		fillItemData(c, magicById, gearById);
		expect(c.items.map((i) => i.name)).toEqual(['+1 Longsword', 'Dawnbringer', '+2 Weapon']);
	});
	it('gives armor and shields of a set kind their bundled AC back', () => {
		const shield = { ...inventoryItem(magicById.get('+1 shield|dmg')!), armor: { type: 'shield' as const, ac: 1 }, equipped: true };
		const c = { ...newCharacter(), acAuto: true, abilities: { ...newCharacter().abilities, dex: 20 }, items: [shield], itemDataVersion: 4 };
		fillItemData(c, magicById, gearById);
		expect(c.items[0].armor).toEqual({ type: 'shield', ac: 2 });
		expect(armorClass(c)).toMatchObject({ total: 18 });
	});
	it('only counts a Rod of Alertness’s AC bonus once it’s planted, so it isn’t an effect', () => {
		expect(magicById.get('rod of alertness|dmg')!.effects?.ac).toBeUndefined();
		const rod = { ...inventoryItem(magicById.get('rod of alertness|dmg')!), attuned: true, effects: { ac: 1 } };
		const c = { ...newCharacter(), items: [rod], itemDataVersion: 1 };
		expect(needsItemData(c)).toBe(true);
		fillItemData(c, magicById, gearById);
		expect(c.items[0].effects).toEqual({});
	});
	it('copies resistances and immunities onto items, but not from potions', () => {
		expect(magicById.get('ring of fire resistance|dmg')!.effects?.resist).toEqual(['fire']);
		expect(magicById.get('periapt of proof against poison|dmg')!.effects).toMatchObject({ immune: ['poison'], conditionImmune: ['poisoned'] });
		expect(magicById.get('potion of fire resistance|dmg')!.effects?.resist).toBeUndefined();
		const ring = { ...inventoryItem(magicById.get('ring of fire resistance|dmg')!), effects: {} };
		const c = { ...newCharacter(), items: [ring], itemDataVersion: 2 };
		expect(needsItemData(c)).toBe(true);
		fillItemData(c, magicById, gearById);
		expect(c.items[0].effects).toEqual({ resist: ['fire'] });
	});
	it('copies what Bracers of Archery do, and fills it in on older entries', () => {
		const training = { weapons: ['longbow', 'shortbow'], damage: 2 };
		const bracers = inventoryItem(magicById.get('bracers of archery|dmg')!);
		expect(bracers).toMatchObject({ attunement: true, effects: { weaponTraining: training } });
		const c = { ...newCharacter(), items: [{ ...bracers, effects: {} }], itemDataVersion: 8 };
		expect(needsItemData(c)).toBe(true);
		fillItemData(c, magicById, gearById);
		expect(c.items[0].effects).toEqual({ weaponTraining: training });
	});
	it('copies how an item is used, and fills it in on older entries', () => {
		expect(inventoryItem(magicById.get('wand of magic missiles|dmg')!).use).toEqual({ times: ['action'] });
		expect(inventoryItem(magicById.get('spell scroll (1st level)|dmg')!).use).toMatchObject({ consumed: true });
		expect(inventoryItem(magicById.get('cloak of protection|dmg')!).use).toBeUndefined();
		expect(gearInventoryItem(gearById.get("alchemist's fire (flask)|phb")!).use).toEqual({ times: ['action'], consumed: true });
		expect(gearInventoryItem(gearById.get("healer's kit|phb")!).charges).toEqual({ max: 10, used: 0 });
		const wand = { ...inventoryItem(magicById.get('wand of magic missiles|dmg')!), use: undefined };
		const kit = { ...gearInventoryItem(gearById.get("healer's kit|phb")!), charges: undefined };
		const c = { ...newCharacter(), items: [wand, kit], itemDataVersion: 5 };
		expect(needsItemData(c)).toBe(true);
		fillItemData(c, magicById, gearById);
		expect(c.items[0].use).toEqual({ times: ['action'] });
		expect(c.items[1]).toMatchObject({ charges: { max: 10, used: 0 }, use: { times: ['action'] } });
	});
	it('has racial increases for every race', () => {
		for (const r of RACES) expect((raceAbilities as Record<string, unknown>)[r.key], r.key).toBeDefined();
	});
});

describe("Volo's and Monsters of the Multiverse races", () => {
	it('has a race entry for every race in races.json, grouped by a known book', () => {
		const keys = new Set(RACES.map((r) => r.key));
		for (const r of races) expect(keys.has(r.key), r.key).toBe(true);
		expect(RACES.filter((r) => r.book === 'VGM')).toHaveLength(13);
		expect(RACES.filter((r) => r.book === 'MPMM')).toHaveLength(30);
		expect(RACES.every((r) => RACE_BOOKS.some((b) => b.key === r.book))).toBe(true);
	});
	it('gives MPMM races the flexible increase and VGM races their fixed ones', () => {
		const trait = (key: string) => races.find((r) => r.key === key)!.traits.find((t) => t.name === 'Ability Score Increase')!.text;
		expect(trait('tabaxi')).toMatch(/^Increase one ability score by 2 and a different one by 1/);
		expect(trait('tabaxi-vgm')).toBe('Your Dexterity score increases by 2, and your Charisma score increases by 1.');
		expect((raceAbilities as Record<string, { asi: unknown }>).tabaxi.asi).toEqual({
			fixed: {},
			choose: { from: ['str', 'dex', 'con', 'int', 'wis', 'cha'], count: 3, amount: 1, max: 2 }
		});
	});
	it('labels new races and subraces', () => {
		expect(raceLabel({ raceKey: 'genasi', subraceKey: 'fire' })).toBe('Fire Genasi');
		expect(raceLabel({ raceKey: 'aasimar-vgm', subraceKey: 'protector' })).toBe('Protector Aasimar');
		expect(raceLabel({ raceKey: 'yuan-ti-pureblood-vgm' })).toBe('Yuan-ti Pureblood');
	});
	it('ends named list items with a period', () => {
		const text = races.find((r) => r.key === 'aasimar')!.traits.find((t) => t.name === 'Celestial Revelation')!.text;
		expect(text).toContain('• Radiant Soul. Two luminous');
	});
	it('gives every resource its own key', () => {
		const keys = RESOURCES.map((r) => r.key);
		expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
	});
});

describe('bundled feats and class options', () => {
	const feats = featsJson as FeatData[];
	const options = optionsJson as ClassOptionData[];

	it('has every PHB/XGE/TCE feat, with choices the app can apply', () => {
		expect(feats.length).toBeGreaterThanOrEqual(72);
		expect(new Set(feats.map((f) => f.id)).size).toBe(feats.length);
		const resilient = feats.find((f) => f.id === 'resilient|phb')!;
		expect(resilient.save).toHaveLength(6);
		expect(resilient.ability?.choose).toHaveLength(6);
		expect(feats.find((f) => f.id === 'tough|phb')?.hpPerLevel).toBe(2);
		expect(feats.find((f) => f.id === 'skilled|phb')?.skills).toEqual({ from: 'any', count: 3 });
		for (const f of feats) {
			if (Array.isArray(f.skills?.from)) for (const k of f.skills.from) expect(SKILL_KEYS).toContain(k);
		}
	});

	it('has the PHB and SCAG backgrounds, with skills the app can apply', () => {
		const backgrounds = backgroundsJson as BackgroundData[];
		expect(backgrounds.length).toBeGreaterThanOrEqual(33);
		expect(new Set(backgrounds.map((b) => b.id)).size).toBe(backgrounds.length);
		for (const b of backgrounds) {
			for (const k of [...b.skills, ...(b.choose?.from ?? [])]) expect(SKILL_KEYS).toContain(k);
			// Two skills in all, as in the PHB.
			expect(b.skills.length + (b.choose?.count ?? 0)).toBe(2);
			expect(b.features.length).toBeGreaterThan(0);
		}
		expect(backgrounds.find((b) => b.id === CUSTOM_BACKGROUND)?.choose).toEqual({ count: 2 });
		// A variant takes the skills of what it copies, with its own feature.
		const spy = backgrounds.find((b) => b.name === 'Criminal (Spy)')!;
		expect(spy.skills).toEqual(['deception', 'stealth']);
		expect(spy.features.map((f) => f.name)).toEqual(['Spy Contact']);
	});

	it('has starting equipment for every class and background, in gear the app knows', () => {
		const kits = equipmentJson as Record<string, ClassKit>;
		const rows = [...Object.values(kits).flatMap((k) => k.rows), ...(backgroundsJson as BackgroundData[]).flatMap((b) => b.equipment)];
		expect(Object.keys(kits).sort()).toEqual(CLASSES.map((c) => c.key).sort());
		expect(kits.monk.gold).toEqual({ count: 5, sides: 4, times: 1 });
		for (const entry of rows.flatMap((r) => r.options.flatMap((o) => o.items))) {
			if (entry.ref) expect(gearById.has(entry.ref)).toBe(true);
			if (entry.pick) expect(gear.filter(KIT_PICKS[entry.pick].fits).length).toBeGreaterThan(0);
			expect(entry.ref || entry.name || entry.pick || entry.coins).toBeTruthy();
		}
		// A background's money is in its pouch, and a bundle arrives as single items.
		const soldier = (backgroundsJson as BackgroundData[]).find((b) => b.name === 'Soldier')!;
		expect(chosenEntries(soldier.equipment, 'background', newKitChoices()).find((e) => e.ref === 'pouch|phb')?.coins).toBe(1000);
		expect(kits.ranger.rows.at(-1)?.options[0].items).toContainEqual({ ref: 'arrow|phb', quantity: 20 });
	});

	it('has beasts with stat blocks Vitals can show', () => {
		const beasts = beastsJson as Beast[];
		expect(new Set(beasts.map((b) => b.id)).size).toBe(beasts.length);
		expect(beasts.filter((b) => b.elemental).map((b) => b.name).sort()).toEqual(['Air Elemental', 'Earth Elemental', 'Fire Elemental', 'Water Elemental']);
		for (const b of beasts) {
			expect(b.hp, b.name).toBeGreaterThan(0);
			expect(b.ac, b.name).toBeGreaterThan(0);
			expect(Object.keys(b.speed).length, b.name).toBeGreaterThan(0);
			for (const a of b.attacks) expect(a.damage, `${b.name} ${a.name}`).toMatch(/^[\dd +-]+ \w+$/);
		}
		const bear = beasts.find((b) => b.name === 'Brown Bear')!;
		expect(bear).toMatchObject({ cr: '1', crValue: 1, ac: 11, hp: 34, str: 19, speed: { walk: 40, climb: 30 } });
		expect(bear.attacks.map((a) => a.name)).toEqual(['Bite', 'Claws']);
		expect(bear.actions[0].name).toBe('Multiattack');
		expect(beasts.find((b) => b.name === 'Giant Spider')?.actions[0].name).toBe('Web (Recharge 5-6)');
	});

	it('has languages for every race, and tools the app lists', () => {
		const known = new Set(gear.map((g) => g.name.toLowerCase()));
		for (const g of TOOL_GROUPS) for (const t of g.tools) if (!t.startsWith('vehicles')) expect(known).toContain(t);
		for (const r of RACES) {
			const c = { classKey: 'fighter', raceKey: r.key, level: 1, feats: [] };
			expect(toolSources(c).flatMap((s) => s.languages).length + toolChoices(c).length).toBeGreaterThan(0);
		}
	});

	it('has the class options level up offers', () => {
		const kinds = new Set(options.map((o) => o.kind));
		expect([...kinds].sort()).toEqual(Object.keys(OPTION_INFO).sort());
		expect(options.filter((o) => o.kind === 'pact-boon').map((o) => o.name).sort()).toEqual([
			'Pact of the Blade',
			'Pact of the Chain',
			'Pact of the Talisman',
			'Pact of the Tome'
		]);
		const thirsting = options.find((o) => o.id === 'thirsting blade|phb');
		expect(thirsting).toMatchObject({ level: 5, pact: 'blade' });
	});
});
