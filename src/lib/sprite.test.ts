import { describe, expect, it } from 'vitest';
import type { InventoryItem } from '$lib/types';
import { heroGear, heroLook, heroTint } from './sprite';

function item(name: string, overrides: Partial<InventoryItem> = {}): InventoryItem {
	return {
		id: name.toLowerCase().replace(/\W+/g, '-'),
		kind: 'magic',
		name,
		type: 'Wondrous item',
		rarity: 'uncommon',
		attunement: false,
		attuned: false,
		quantity: 1,
		equipped: true,
		notes: '',
		...overrides
	};
}

const weapon = (name: string, ranged = false) =>
	item(name, { kind: 'gear', type: 'Weapon', weapon: { base: name.toLowerCase(), category: 'martial', damage: '1d8', damageType: 'slashing', ranged, properties: [] } });

describe('heroGear', () => {
	it('draws what is equipped and worn', () => {
		const gear = heroGear({
			items: [
				weapon('Longsword'),
				weapon('Longbow', true),
				item('Chain Mail', { kind: 'gear', type: 'Heavy armor', armor: { type: 'heavy', ac: 16 } }),
				item('Shield', { kind: 'gear', type: 'Shield', armor: { type: 'shield', ac: 2 } }),
				item('Cloak of Protection'),
				item('Ring of Protection', { type: 'Ring' }),
				item('Backpack', { kind: 'gear', type: 'Adventuring gear', container: { lb: 30 } }),
				item('Pouch', { kind: 'gear', type: 'Adventuring gear', container: { lb: 6 } }),
				item('Sack', { kind: 'gear', type: 'Adventuring gear', container: { lb: 30 } })
			]
		});
		expect(gear.armor).toBe('heavy');
		expect(new Set(gear.layers)).toEqual(new Set(['sword', 'bow', 'armor', 'shield', 'cloak', 'ring', 'back', 'pouch', 'sack']));
	});

	it('leaves out what is carried but not on, and what is in a stash', () => {
		const gear = heroGear({
			items: [item('Boots of Elvenkind', { equipped: false }), item('Amulet of Health', { stash: 'hall' }), item('Bag of Tricks')]
		});
		expect(gear.layers).toEqual([]);
	});
});

describe('heroLook', () => {
	const look = (c: Parameters<typeof heroLook>[0]) => heroLook(c);

	it('takes skin and hair from the race and subrace', () => {
		expect(look({ classKey: 'fighter' })).toMatchObject({ skin: 'peach', hair: 'brown' });
		expect(look({ classKey: 'fighter', raceKey: 'elf', subraceKey: 'drow' })).toMatchObject({ skin: 'drow', hair: 'white' });
		expect(look({ classKey: 'fighter', raceKey: 'dragonborn', subraceKey: 'red' }).skin).toBe('red');
		expect(look({ classKey: 'fighter', raceKey: 'tabaxi-vgm' }).race.art).toBe('tabaxi');
	});

	it('draws subraces with art of their own, and a fallen aasimar without a halo', () => {
		expect(look({ classKey: 'fighter', raceKey: 'genasi', subraceKey: 'fire' }).race.art).toBe('firegen');
		expect(look({ classKey: 'fighter', raceKey: 'aasimar' }).race.halo).toBe(true);
		expect(look({ classKey: 'fighter', raceKey: 'aasimar', subraceKey: 'fallen' }).race.halo).toBe(false);
	});

	it('takes the build from the gender, or the player when that does not say', () => {
		expect(look({ classKey: 'bard', gender: 'male' }).build).toBe('m');
		expect(look({ classKey: 'bard', gender: 'female', look: { build: 'm' } }).build).toBe('f');
		expect(look({ classKey: 'bard', gender: 'nonbinary', look: { build: 'm' } }).build).toBe('m');
		expect(look({ classKey: 'bard' }).build).toBe('f');
	});

	it('dresses an unknown class as a fighter', () => {
		expect(look({ classKey: 'gunslinger' }).outfit).toBe('fighter');
	});

	it("uses the player's colours over the race's, and ignores ones it doesn't know", () => {
		const c = { classKey: 'fighter', raceKey: 'tiefling', look: { skin: 'blue', hair: 'mauve' } };
		expect(look(c)).toMatchObject({ skin: 'blue', hair: 'purple' });
	});
});

describe('heroTint', () => {
	it('takes the colour of what was used, or the moment\'s own', () => {
		expect(heroTint('hit')).toBe('--color-hit');
		expect(heroTint('heal')).toBe('--color-heal');
		expect(heroTint('cast', 'fire')).toBe('--color-warning');
		expect(heroTint('use', 'poison')).toBe('--color-hp-high');
	});
});
