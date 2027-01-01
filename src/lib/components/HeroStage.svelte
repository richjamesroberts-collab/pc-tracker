<script lang="ts">
	import { untrack } from 'svelte';
	import HeroBackdrop from './HeroBackdrop.svelte';
	import HeroSprite from './HeroSprite.svelte';
	import LookSheet from './LookSheet.svelte';
	import { session } from '$lib/session.svelte';
	import { bladesongActive } from '$lib/rules/stats';
	import { heroGear, heroLook } from '$lib/sprite';
	import { headTop } from '$lib/hero-draw';
	import type { Character } from '$lib/types';

	/**
	 * The hero on the Vitals stage (it fills its parent), playing whatever the character just did (`session.act`). If
	 * that's out of view, a close-up jumps to the corner of the screen for the moment. `floating` leaves only that:
	 * nothing on the page until there's something to play (the Spells tab). Tapping the hero opens the look.
	 */
	let { floating = false }: { floating?: boolean } = $props();

	/** The close-up's figure, cropped to head and chest by its tile. */
	const CLOSE_UP = 210;

	const c = $derived(session.character as Character);
	const gear = $derived(heroGear(c));
	const look = $derived(heroLook(c));
	const act = $derived(session.heroAct);
	const down = $derived(c.hpCurrent <= 0 && !c.wildShape);
	const song = $derived(bladesongActive(c));
	const label = $derived(`${c.name}${down ? ', down' : ''}`);

	let slot = $state<HTMLElement>();
	let lookOpen = $state(false);
	/** The stage is scrolled out of view. */
	let hidden = $state(false);

	$effect(() => {
		const playing = !!act;
		untrack(() => {
			const r = slot?.getBoundingClientRect();
			hidden = playing && !!r && (r.bottom < 0 || r.top > window.innerHeight);
		});
	});
</script>

{#if act && (floating || hidden)}
	<span class="corner" class:below={floating} class:flat={down} aria-hidden="true">
		<HeroBackdrop />
		<span class="crop" style:top={down ? undefined : `${10 - headTop(look) * CLOSE_UP}px`}>
			<HeroSprite {gear} {look} height={down ? 84 : CLOSE_UP} {label} {act} {down} {song} />
		</span>
	</span>
{/if}

{#if !floating}
	<div class="slot" class:down bind:this={slot}>
		<HeroBackdrop />
		<button type="button" class="stand" aria-label="{label}. Change how they look." onclick={() => (lookOpen = true)}>
			<HeroSprite {gear} {look} {label} {act} {down} {song} />
		</button>
	</div>
	<LookSheet open={lookOpen} onclose={() => (lookOpen = false)} />
{/if}

<style>
	.slot {
		position: absolute;
		inset: 0;
		overflow: hidden;
	}

	.slot.down {
		--floor: 62px;
	}

	.stand {
		position: absolute;
		left: 2px;
		bottom: 3px;
		padding: 0;
		border: 0;
		background: none;
	}

	.down .stand {
		left: 10px;
		bottom: 2px;
	}

	/* Off the page for a moment, so what just happened is still seen. */
	.corner {
		position: fixed;
		inset: calc(10px + env(safe-area-inset-top)) 12px auto auto;
		width: 88px;
		height: 100px;
		z-index: 31;
		border: 2px solid var(--color-text);
		border-radius: 14px;
		overflow: hidden;
		box-shadow: var(--shadow-lg);
		pointer-events: none;
	}

	.crop {
		position: absolute;
		left: 50%;
		transform: translateX(-50%);
	}

	.flat .crop {
		bottom: 8px;
	}

	/* Clear of the cast summary at the top of the Spells tab. */
	.corner.below {
		top: calc(112px + env(safe-area-inset-top));
	}
</style>
