// @ts-nocheck (a plain Node script; the project has no Node types)
// Lists the hero's artwork in static/hero, with a version made from its contents, so phones fetch it again when it changes.
// Run after adding or changing a picture: npm run hero
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const art = join(root, 'static/hero');

export function listArt() {
	const hash = createHash('sha256');
	const files = {};
	const folders = readdirSync(art).filter((d) => !d.startsWith('.') && d !== 'races');
	const races = readdirSync(join(art, 'races')).filter((d) => !d.startsWith('.'));
	for (const dir of [...folders, ...races.map((r) => `races/${r}`)].sort()) {
		files[dir] = readdirSync(join(art, dir))
			.filter((f) => f.endsWith('.webp'))
			.sort()
			.map((f) => f.slice(0, -5));
		for (const f of files[dir]) hash.update(`${dir}/${f}`).update(readFileSync(join(art, dir, `${f}.webp`)));
	}
	return { version: hash.digest('hex').slice(0, 10), files };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const list = listArt();
	writeFileSync(join(root, 'src/lib/data/hero-art.json'), JSON.stringify(list, null, '\t') + '\n');
	console.log(`${Object.values(list.files).flat().length} pictures, version ${list.version}`);
}
