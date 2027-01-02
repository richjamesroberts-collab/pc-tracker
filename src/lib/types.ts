export interface Spell {
	/** `name|source`, lowercased (e.g. `fireball|phb`), or `custom-<uuid>` for player-entered spells. */
	id: string;
	name: string;
	source: string;
	level: number;
	school: string;
	time: string;
	range: string;
	components: string;
	duration: string;
	concentration: boolean;
	ritual: boolean;
	/** Lowercase class keys whose spell list includes this spell. */
	classes: string[];
	text: string;
	higher?: string;
	/** Where the spell was loaded from at runtime: 'builtin', a pack id, or 'custom'. Not saved. */
	pack?: string;
}

/** A set of spells imported from a .spellpack.json file and stored on this device. */
export interface SpellPack {
	id: string;
	name: string;
	version: string;
	description?: string;
	spells: Spell[];
	importedAt: string;
}

export interface CharacterSpell {
	id: string;
	/** Prepared casters choose which spells are ready each day; known casters always have them ready. */
	prepared: boolean;
	/**
	 * Picked for a spell grant (rules/grants.ts): a choice key (`cleric/nature#1:0`, the Nature domain's druid
	 * cantrip) or, with `replaces`, the grant key of a subclass list it was swapped into.
	 */
	grant?: string;
	/** The granted spell this one replaced at a level up (Aberrant Mind, Clockwork Soul). */
	replaces?: string;
}

export interface DeathSaves {
	successes: number;
	failures: number;
}

export interface CustomResource {
	id: string;
	name: string;
	max: number;
	/** 'none': spent uses only come back when the player restores them. */
	reset: 'short' | 'long' | 'none';
	used: number;
}

/** Charges on a wand or staff, or uses of anything else the player wants to count. */
export interface ItemCharges {
	max: number;
	used: number;
	/** What comes back at dawn: 'all', a number ('3') or dice ('1d6 + 1'). Nothing when absent. */
	regain?: string;
}

/** The kinds of action an item's description says it's used with. */
export type UseTime = 'action' | 'bonus' | 'reaction';

/** How an item is used in play, read from its description (see rules/usable.ts). */
export interface ItemUse {
	/** Action first, then bonus action, then reaction; empty when it doesn't say (spell scrolls). */
	times: UseTime[];
	/** Using it uses one up (scrolls, alchemist's fire, feather tokens). */
	consumed?: boolean;
}

export type ArmorType = 'light' | 'medium' | 'heavy' | 'shield';

export type Gender = 'female' | 'male' | 'nonbinary';

/** Base AC of a suit of armor, or a shield's bonus (normally 2). */
export interface ItemArmor {
	type: ArmorType;
	ac: number;
	/** The PHB armor a magic armor of any kind was picked as, lowercase ("chain mail"). */
	base?: string;
}

/** What an item does to the character's numbers while in use (attuned if it needs it, worn if it's armor). */
export interface ItemEffects {
	/** Scores that become this value unless already higher (Headband of Intellect: INT 19). */
	set?: Partial<AbilityScores>;
	/** Scores raised by this much, up to `addMax` (Ioun Stone of Agility: DEX +2, max 20). */
	add?: Partial<AbilityScores>;
	addMax?: number;
	ac?: number;
	spellAttack?: number;
	spellDc?: number;
	/** The AC bonus only counts without armor or a shield (Bracers of Defense). */
	unarmoredOnly?: boolean;
	/** Magic weapons: bonus to attack and damage rolls (+1 Weapon). */
	attack?: number;
	damage?: number;
	/** Worn items that help with certain weapons: proficiency with them, and bonus damage (Bracers of Archery). */
	weaponTraining?: { weapons: string[]; damage: number };
	/** Damage types resisted (lowercase: "fire"). */
	resist?: string[];
	/** Damage types the wearer is immune to. */
	immune?: string[];
	/** Conditions the wearer can't have ("poisoned"). */
	conditionImmune?: string[];
}

export type WeaponProperty =
	| 'ammunition'
	| 'finesse'
	| 'heavy'
	| 'light'
	| 'loading'
	| 'reach'
	| 'special'
	| 'thrown'
	| 'two-handed'
	| 'versatile';

/** What a weapon does when it hits, copied from the PHB weapon it is (a +1 Weapon becomes a longsword when the player picks). */
export interface ItemWeapon {
	/** The PHB weapon, lowercase ("longsword"): what proficiency is checked against. */
	base: string;
	category: 'simple' | 'martial';
	/** Ranged weapon (bows, crossbows, darts, slings, nets); thrown melee weapons are melee. */
	ranged: boolean;
	/** "1d8", or "1" for a blowgun; empty for a net. */
	damage: string;
	/** slashing, piercing or bludgeoning; empty for a net. */
	damageType: string;
	properties: WeaponProperty[];
	/** Damage when used two-handed. */
	versatile?: string;
	/** Normal and long range in feet, for ranged and thrown weapons. */
	range?: [number, number];
}

/** Something that holds gear: a pouch, a backpack, a Bag of Holding. */
export interface ItemContainer {
	/** Pounds of gear it holds, coins at 50 to the pound; absent when no limit is given (Portable Hole). */
	lb?: number;
	/** What's inside adds nothing to the weight carried; only the container's own weight counts (Bag of Holding). */
	weightless?: boolean;
}

/** Something the character carries. Bundled items copy their name, type, rarity, weight and charges when added. */
export interface InventoryItem {
	/** Unique per entry, so two +1 Weapons can be a longsword and a dagger. */
	id: string;
	/** Magic items and mundane gear are listed separately. */
	kind: 'magic' | 'gear';
	/** Bundled item id (`name|source`, see items.json or gear.json by kind); absent for custom items. */
	ref?: string;
	/** Starts as the bundled name; the player can make it specific ("+1 Longsword"). */
	name: string;
	/** "Wand", "Wondrous item", "Weapon (any sword)"; empty when unknown. */
	type: string;
	/** common, uncommon, rare, very rare, legendary, artifact; empty when unknown. */
	rarity: string;
	/** Requires attunement. */
	attunement: boolean;
	attuned: boolean;
	quantity: number;
	/** Pounds each; absent when unknown or weightless. */
	weight?: number;
	/** Armor or a shield; its AC counts while `equipped`. */
	armor?: ItemArmor;
	/** A weapon; it's listed under Attacks while `equipped`. */
	weapon?: ItemWeapon;
	/** Armor being worn, a weapon at hand, or a container worn or carried for use (a belt pouch, a backpack). */
	equipped?: boolean;
	/** Copied from the bundled item. Absent on entries added before effects were tracked, until filled in. */
	effects?: ItemEffects;
	charges?: ItemCharges;
	/** How a bundled item is used, copied from its description; custom items' are read from `notes` instead. */
	use?: ItemUse;
	/** It holds other items; copied from bundled containers, or set by the player on a custom one. */
	container?: ItemContainer;
	/** Coins kept in this container. */
	coins?: Coins;
	/** The container entry it's in. Its contents always share the container's `stash`. */
	inside?: string;
	/** The stash it's kept in (a place or the party's Bag of Holding); absent when the character carries it. */
	stash?: string;
	/** The description for custom items; the player's own notes for bundled ones. */
	notes: string;
}

/** A form from beasts.json. Copied onto the character while they're in it, so Vitals and backups don't need the file. */
export interface Beast {
	/** `name|source`, lowercased. */
	id: string;
	name: string;
	source: string;
	/** As written: "1/4". */
	cr: string;
	crValue: number;
	size: string;
	/** Circle of the Moon's Elemental Wild Shape, not a beast. */
	elemental?: true;
	ac: number;
	/** "natural armor". */
	acFrom?: string;
	hp: number;
	hpFormula: string;
	speed: { walk?: number; fly?: number; swim?: number; climb?: number; burrow?: number };
	str: number;
	dex: number;
	con: number;
	passive: number;
	senses: { name: string; range: number }[];
	resist?: string[];
	immune?: string[];
	conditionImmune?: string[];
	traits: { name: string; text: string }[];
	attacks: { name: string; toHit: number; reach: string; damage: string; ranged: boolean; rider?: string }[];
	/** Actions without an attack roll: Multiattack, Swallow. */
	actions: { name: string; text: string }[];
}

export type Ability = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
export type Skill =
	| 'acrobatics'
	| 'animal-handling'
	| 'arcana'
	| 'athletics'
	| 'deception'
	| 'history'
	| 'insight'
	| 'intimidation'
	| 'investigation'
	| 'medicine'
	| 'nature'
	| 'perception'
	| 'performance'
	| 'persuasion'
	| 'religion'
	| 'sleight-of-hand'
	| 'stealth'
	| 'survival';
export type AbilityScores = Record<Ability, number>;

/** A sense the player adds themselves (Devil's Sight, Goggles of Night, a Custom Lineage's darkvision). */
export interface CustomSense {
	id: string;
	/** "Darkvision", "Blindsight", "Tremorsense", "Truesight", or anything else. */
	name: string;
	/** Feet. */
	range: number;
}

/** A resistance or immunity the player adds themselves (Infernal Constitution, a boon, a DM ruling). */
export interface CustomDefense {
	id: string;
	kind: 'resistance' | 'immunity';
	/** Damage type or condition, lowercase: "cold", "charmed". */
	name: string;
	/** Where it comes from, shown in the breakdown: "Infernal Constitution". */
	source?: string;
}

/** A feat the character has. Choices it gave (ability increases, skills, saves) are already in the other fields. */
export interface CharacterFeat {
	id: string;
	/** Bundled feat id (`name|source`, see feats.json); absent for one the player typed in. */
	ref?: string;
	name: string;
	/** Character level it was taken at; absent for a feat from race or background. */
	level?: number;
	/** What it raised, for the breakdown on PC Log (base `abilities` already include it). */
	abilities?: Ability[];
	/** Extra max HP per level (Tough), copied from the bundled feat so HP for new levels stays synchronous. */
	hpPerLevel?: number;
}

/** Tools and languages something gives: fixed ones (tools lowercase, as in `TOOL_GROUPS` in rules/tools.ts) and picks it owes. */
export interface ToolLanguages {
	tools?: string[];
	languages?: string[];
	/** Tools to pick; `from` lists tools or `TOOL_GROUPS` keys, and any tool when left out. */
	pickTools?: { count: number; from?: string[] }[];
	pickLanguages?: number;
	/** Picks that can be tools or languages (Custom Background). */
	pickEither?: number;
}

/** The character's background, copying what the app needs from backgrounds.json. */
export interface CharacterBackground extends ToolLanguages {
	/** Bundled background id (`name|source`). */
	ref: string;
	/** The bundled name, or the player's own for a Custom Background. */
	name: string;
	/** Skills it gives outright; picks from `choose` go in `skillProficiencies` like any other. */
	skills: Skill[];
	/** Skills it lets the player pick; any skill when `from` is left out. */
	choose?: { count: number; from?: Skill[] };
}

/** Invocations, pact boons, maneuvers, arcane shots, runes, infusions and elemental disciplines (options.json `kind`). */
export type ClassOptionKind = 'invocation' | 'pact-boon' | 'maneuver' | 'arcane-shot' | 'rune' | 'infusion' | 'discipline';

/** One pick from a class option list, copied from options.json so lists work without loading it. */
export interface ClassOption {
	/** Bundled option id (`name|source`). */
	ref: string;
	name: string;
	kind: ClassOptionKind;
}

export type Coin = 'cp' | 'sp' | 'ep' | 'gp' | 'pp';
export type Coins = Record<Coin, number>;

/** Somewhere the character keeps things they aren't carrying. */
export interface Stash {
	id: string;
	/** "Guild hall", "Bank", "Party Bag of Holding". */
	name: string;
	/**
	 * 'bag': the party's Bag of Holding, carried by someone else (500 lb); 'mount': a horse, mule or other animal
	 * carrying things for the character; 'place': a guild hall, safe house or bank.
	 */
	kind: 'bag' | 'mount' | 'place';
	/** A mount's carrying capacity in pounds. */
	lb?: number;
	coins: Coins;
}

export interface Character {
	id: string;
	name: string;
	/** Portrait as a small data URL (256px square). */
	image?: string;
	classKey: string;
	subclassKey?: string;
	/** Race key from `RACES` in src/lib/data/races.ts. */
	raceKey?: string;
	/** Subrace (or dragon ancestry) key within the race. */
	subraceKey?: string;
	background?: CharacterBackground;
	level: number;
	/** Experience points. */
	xp: number;
	/** The group levels up at story milestones, so XP isn't tracked. */
	milestone: boolean;
	/**
	 * Base ability scores (1-30): before racial increases and magic items, including Ability Score
	 * Improvements from levelling. See `abilityScores` in rules/stats.ts for the totals.
	 */
	abilities: AbilityScores;
	/** Picks for a race's free increases (Half-Elf, Variant Human, Custom Lineage). */
	raceAbilityChoices: Ability[];

	/** AC as worked out by rules/stats.ts `recompute`; don't set directly. */
	ac: number;
	/** Work AC out from equipped armor, DEX and features; otherwise `acBase` is the AC. */
	acAuto: boolean;
	/** AC the player entered, used when `acAuto` is off (magic item bonuses go on top). */
	acBase: number;
	/** Temp AC (Shield spell, cover), shown on Vitals; added in either mode until cleared or a long rest. */
	acAdjust: number;
	/** Max HP as worked out (`hpBase` plus Constitution changes from magic items); don't set directly. */
	hpMax: number;
	/** Max HP the player entered, without magic items. */
	hpBase: number;
	hpCurrent: number;
	tempHp: number;
	deathSaves: DeathSaves;
	stable: boolean;
	/** Hit dice spent (one per level in total, the class's hit die); half come back on a long rest. */
	hitDiceUsed: number;
	/** The form taken with Wild Shape: its own hit points, while `hpCurrent` waits for the character to revert. */
	wildShape?: { hp: number; beast: Beast };
	/** A Bladesinger's Bladesong is going: see `bladesongActive` in rules/stats.ts. */
	bladesong?: boolean;
	/** What a College of Swords bard rolled for Defensive Flourish, on AC until their next turn: see `flourishAc` in rules/stats.ts. */
	defensiveFlourish?: number;

	/**
	 * Weapon proficiencies beyond class, subclass and race (feats, multiclassing, a Kensei's or Bladesinger's pick):
	 * 'simple', 'martial', or a PHB weapon's lowercase name.
	 */
	weaponProficiencies: string[];
	/** Skill proficiencies the player picked (class, background, feats, racial choices); fixed racial and background ones are added in rules/skills.ts. */
	skillProficiencies: Skill[];
	/** Skills with expertise (double proficiency): Rogue, Bard, feats. */
	skillExpertise: Skill[];
	/** Saving throw proficiencies beyond the class's (Resilient feat); see rules/saves.ts. */
	saveProficiencies: Ability[];
	/** Tool proficiencies the player picked, lowercase; what class, race, background and feats give is in rules/tools.ts. */
	toolProficiencies: string[];
	/** Languages the player picked; what class, race, background and feats give is in rules/tools.ts. */
	languages: string[];
	/** Fighting style keys from `FIGHTING_STYLES` in rules/attacks.ts. */
	fightingStyles: string[];
	/** Feats taken at level up (or added in Edit). */
	feats: CharacterFeat[];
	/** Invocations, maneuvers, infusions and the like the character knows. */
	classOptions: ClassOption[];
	/** Senses beyond race and class. */
	senses: CustomSense[];
	/** Resistances and immunities beyond race, class and items. */
	defenses: CustomDefense[];

	speed?: number;
	/** Initiative as worked out (DEX plus features), or `initiativeOverride`; don't set directly. */
	initiativeModifier?: number;
	/** Player-set initiative that replaces the worked-out one (Alert feat, a DM ruling). */
	initiativeOverride?: number;
	/** Player-set passive Perception that replaces the worked-out one (`passivePerception` in rules/skills.ts). */
	passivePerception?: number;

	/** Spellcasting ability modifier as worked out from ability scores, or `spellModOverride`; don't set directly. */
	spellMod: number;
	/** Player-set spellcasting modifier that replaces the worked-out one. */
	spellModOverride?: number;
	/** Spent slots per spell level, e.g. { 1: 2 } = two 1st-level slots used. */
	slotsUsed: Record<number, number>;
	/** Extra slots made with Font of Magic; they vanish on a long rest. */
	bonusSlots: Record<number, number>;
	pactSlotsUsed: number;
	/** Mystic Arcanum levels (6-9) already cast since the last long rest. */
	arcanumUsed: number[];
	sorceryPointsUsed: number;
	metamagic: string[];
	/** Uses spent per class/race feature counter, keyed by resource id (e.g. { rage: 2 }). */
	resourcesUsed: Record<string, number>;
	/** Player-defined counters. */
	customResources: CustomResource[];

	spells: CharacterSpell[];
	/** Which list of a subclass's spells the player picked, by owner: { 'druid/land': 'Arctic' }. */
	grantVariants?: Record<string, string>;
	customSpells: Spell[];
	/**
	 * Copies of the pack spells this character uses, so a backup restored on a phone
	 * without the pack still shows them. An installed pack's version takes priority.
	 */
	spellCache: Spell[];
	concentration?: string;
	/** The spell in `concentration` is on this character, not an ally: its AC bonus counts (see `concentrationAc` in rules/stats.ts). */
	concentrationOnSelf?: boolean;

	items: InventoryItem[];
	/** Which `ITEM_DATA_VERSION` the bundled-item copies on `items` were last filled in from (see data/content.ts). */
	itemDataVersion?: number;
	/**
	 * Coins on the character that aren't in a container: from before coins went in containers, or change with nowhere
	 * to go. Coins in containers are on the container entries (`InventoryItem.coins`).
	 */
	coins: Coins;
	/** The party's Bag of Holding and places where the character keeps things. */
	stashes: Stash[];
	/** 'variant': the PHB's variant encumbrance (speed drops at 5 and 10 × STR); otherwise only carrying capacity counts. */
	encumbranceRule?: 'variant';

	/** The character's gender, for how the hero is drawn. */
	gender?: Gender;
	/**
	 * Skin and hair colours the player picked for the hero, over the race's (keys of `SKIN_TONES`/`HAIR_TONES` in
	 * sprite.ts), and which figure to draw (feminine or masculine) when the gender doesn't say.
	 */
	look?: { skin?: string; hair?: string; build?: 'f' | 'm' };

	notes: string;
	createdAt: string;
	updatedAt: string;
	lastBackupAt?: string;
}
