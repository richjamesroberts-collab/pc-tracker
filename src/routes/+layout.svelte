<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Toast from '$lib/components/Toast.svelte';
	import { pendingRestore } from '$lib/backup/pending';
	import { db } from '$lib/db';
	import { keepHeroArt } from '$lib/hero-art';
	import { library } from '$lib/library.svelte';
	import { heroLook, type HeroLook } from '$lib/sprite';
	import { theme } from '$lib/theme.svelte';

	let { children } = $props();

	onMount(() => {
		void library.load();
		theme.start();

		// Once the app has settled, save the hero artwork of everyone on this phone, for when there's no signal.
		setTimeout(async () => {
			const looks: HeroLook[] = [];
			await db.characters.each((c) => void looks.push(heroLook(c)));
			await keepHeroArt(looks);
		}, 3000);

		// Restore links look like https://host/?restore=<code>; hand the code to the import page.
		const url = new URL(location.href);
		const code = url.searchParams.get('restore');
		if (code) {
			pendingRestore.code = code;
			url.searchParams.delete('restore');
			history.replaceState(history.state, '', url.pathname + url.search + url.hash);
			goto(resolve('/import'));
		}
	});
</script>

{@render children()}
<Toast />
