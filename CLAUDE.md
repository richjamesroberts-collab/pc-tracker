# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project Overview

D&D 5e (2014) **player** tracker: a phone-first web app each player uses at the table for their own character. Sister project to `../5e-dm-assistant` (the DM's tool) but fully standalone: no sync, no backend, each phone keeps its own data. Read the code for what it tracks; the rules below are what the code won't tell you.

## Tech Stack

- Svelte 5 (runes) + SvelteKit, `adapter-static` with **hash routing** (`router.type: 'hash'`), so the build is a single `index.html` that works on any static host. Hash routing ignores `+page.ts`/`+layout.ts` page options; don't add them. For a subfolder host set `BASE_PATH` at build time (the GitHub Pages workflow does this).
- TypeScript, Dexie.js over IndexedDB (`pc-tracker` database, `characters` table).
- Vitest for rules and backup tests.
- Service worker (`src/service-worker.ts`) for offline use; manifest and icons in `static/`.
- All colours come from theme tokens in `src/app.css` (shared with the DM assistant). The hero uses the `--color-px-*` tokens, the same in both themes.
- Animations respect reduced motion.

## Game data

- `npm run data` regenerates the bundled JSON in `src/lib/data/` from a local 5etools checkout (`../5etools-2014-src`, override with `FIVETOOLS_DIR`). Never hand-edit the generated JSON; change the script. Hand tables (e.g. `CAST_OVERRIDES`, `SUBCLASS_KEYS`) live in the script.
- The script fails if counts drop or a PHB/XGE/TCE subclass has no key in `SUBCLASS_KEYS`.
- The output is committed and shipped publicly, by the owner's choice.
- MPMM reprints every VGM race: the MPMM version has the plain key (`tabaxi`), the VGM one a `-vgm` suffix (`tabaxi-vgm`).
- Spell packs (`.spellpack.json`, `spellPacks` table) are extra spells a player imports. Characters keep a `spellCache` copy of pack spells they use so backups restore without the pack. Lookup order: bundled spells (overridden by packs with the same id) → custom spells → cache.

## Rules that must hold

- **All changes go through `session.mutate(label, fn)`** (`src/lib/session.svelte.ts`): copies, applies, saves, offers Undo. Mutate the `Character` draft in place. `session.record` saves bookkeeping without an undo step.
- **Never set `ac`, `hpMax`, `spellMod` or `initiativeModifier` directly.** The player enters base values; `recompute` in `src/lib/rules/stats.ts` derives these after every mutate/record, on load and on import.
- **Derived values are worked out, not stored**: attacks, skill and save modifiers, fixed granted spells. Each part carries a `from` saying where it comes from, shown in the breakdown sheets.
- Item effects are copied onto inventory entries so `recompute` stays synchronous. When bundled items gain new copied fields, bump `ITEM_DATA_VERSION` and extend `fillItemData`. Older characters must show unchanged AC and max HP after migration.
- Inventory items copy name, type, rarity, attunement, weight and charges when added; only description and stats are looked up by `ref`.
- New characters and level ups only offer what's valid (choice limits, prerequisites). Edit accepts anything, for DM rulings and multiclassing. The new-character form never shows subclass, max HP, fighting styles, feats, class options or metamagic; the level steps (`LevelUpFlow`) ask for those.
- **Backups**: when the `Character` shape changes, give new fields defaults in `readBackup` and add a Dexie upgrade so old backups still import. Bump `SCHEMA_VERSION` only for changes older apps can't read. Restore links carry no portrait or spell copies.

## Where things live

- `src/lib/rules/`: pure 5e rules, tested in `*.test.ts` alongside (e.g. `rules.test.ts`). Key files: `stats.ts` (derived numbers, Bladesong), `attacks.ts`, `skills.ts`, `saves.ts`, `carry.ts` (containers, stashes, coins, encumbrance, `overLimit` hard limit), `slots.ts` (worn item slots), `grants.ts` (granted spells), `levelup.ts`, `wildshape.ts`, `potions.ts`, `usable.ts`, `features.ts` (`RESOURCES` counters).
- The comic ink hero, driven by `session.act(pose, fx)`: `src/lib/sprite.ts` (race looks, gear, poses), `hero-draw.ts` (stacks the pictures in `static/hero`), `hero-art.ts` (loads them and keeps this phone's characters' ones offline), `HeroSprite.svelte` / `HeroStage`. After changing a picture run `npm run hero`, which updates the list and version in `src/lib/data/hero-art.json`.
- `src/lib/library.svelte.ts`: spell library and lookup.
- `src/lib/data/`: class/race keys, lazy loaders for the generated JSON.
- `src/lib/backup/`: backup format, `readBackup` migration, restore links, spell pack files, back-up reminders.
- Routes: `/`, `/new`, `/import`, `/packs`, and per character `/c/[id]` (Vitals), `/stats`, `/spells`, `/book`, `/features`, `/inventory`, `/edit`, `/level-up`.

## Deploy

`.github/workflows/deploy.yml` tests, builds and publishes to GitHub Pages on every push to `main`.

## Commands

```bash
npm run data         # Regenerate bundled game data from 5etools (alias: npm run spells)
npm run dev          # Dev server on localhost
npm run dev:phone    # Dev server on the LAN, open http://<laptop-ip>:5173 on a phone
npm run build        # Static site in build/
npm run preview      # Serve the build on the LAN
npm run check        # svelte-check
npm test             # Vitest
```
