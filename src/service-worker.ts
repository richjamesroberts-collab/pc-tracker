/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />
// Caches the whole app on install so it opens with no signal at the table. The hero's artwork is the exception: there's
// a lot of it, so `hero-art.ts` keeps just what this phone's characters need, in a cache that outlives app updates.
import { build, files, version } from '$service-worker';

const sw = self as unknown as ServiceWorkerGlobalScope;
const CACHE = `pc-tracker-${version}`;
/** Also in `hero-art.ts`. */
const HERO_CACHE = 'pc-tracker-hero';
const isHeroArt = (path: string) => path.includes('/hero/') && path.endsWith('.webp');
const ASSETS = [...build, ...files.filter((f) => !isHeroArt(f))];

sw.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(['./', ...ASSETS]))
			.then(() => sw.skipWaiting())
	);
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== HERO_CACHE).map((k) => caches.delete(k))))
			.then(() => sw.clients.claim())
	);
});

sw.addEventListener('fetch', (event) => {
	if (event.request.method !== 'GET') return;
	const url = new URL(event.request.url);
	if (url.origin !== sw.location.origin) return;

	if (isHeroArt(url.pathname)) {
		// The address carries the artwork's version, so a saved picture is always the right one.
		event.respondWith(
			(async () => {
				const cache = await caches.open(HERO_CACHE);
				const cached = await cache.match(event.request);
				if (cached) return cached;
				const res = await fetch(event.request);
				if (res.ok) await cache.put(event.request, res.clone());
				return res;
			})()
		);
		return;
	}

	event.respondWith(
		(async () => {
			const cache = await caches.open(CACHE);
			// Built assets are content-hashed, so cache-first is safe.
			const cached = await cache.match(event.request, { ignoreSearch: url.pathname === new URL('./', sw.location.href).pathname });
			if (cached && ASSETS.some((a) => url.pathname.endsWith(a.replace(/^\.?\//, '')))) return cached;
			try {
				const res = await fetch(event.request);
				if (res.ok) cache.put(event.request, res.clone());
				return res;
			} catch {
				if (cached) return cached;
				// Offline and not cached: fall back to the app shell (restore links carry a ?restore= query).
				return (await cache.match('./')) ?? Response.error();
			}
		})()
	);
});
