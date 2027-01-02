<script lang="ts">
	import { untrack } from 'svelte';
	import Sheet from './Sheet.svelte';
	import { session } from '$lib/session.svelte';
	import { FLOURISHES, freeFlourish, type FlourishKey } from '$lib/rules/features';
	import type { Character } from '$lib/types';

	// Pick a Blade Flourish after a hit. Defensive asks for the number rolled, which goes on AC.

	let {
		open,
		left,
		die,
		onclose,
		onpick
	}: {
		open: boolean;
		/** Bardic Inspiration uses left. */
		left: number;
		/** The Bardic Inspiration die: "d8". */
		die: string;
		onclose: () => void;
		onpick: (key: FlourishKey, how: { rolled?: number; free: boolean }) => void;
	} = $props();

	const c = $derived(session.character as Character);
	const canFree = $derived(freeFlourish(c));
	/** Master's Flourish: a d6 instead of spending a die. */
	let free = $state(false);
	let rolling = $state(false);

	$effect(() => {
		if (!open) return;
		untrack(() => {
			rolling = false;
			free = canFree && left < 1;
		});
	});

	const using = $derived(free ? 'd6' : die);
	const faces = $derived(Array.from({ length: Number(using.slice(1)) || 0 }, (_, i) => i + 1));

	function pick(key: FlourishKey) {
		if (key === 'defensive') rolling = true;
		else onpick(key, { free });
	}
</script>

<Sheet {open} {onclose} label="Blade Flourish">
	{#if rolling}
		<button type="button" class="back" onclick={() => (rolling = false)}>‹ Back</button>
		<h2>Defensive Flourish</h2>
		<p class="sub">Roll a {using} and tap the number. It goes on your AC; add it to the damage too.</p>
		<div class="faces">
			{#each faces as n (n)}
				<button type="button" aria-label="Rolled {n}" onclick={() => onpick('defensive', { rolled: n, free })}>{n}</button>
			{/each}
		</div>
	{:else}
		<h2>Blade Flourish</h2>
		<p class="sub">When a weapon attack from your Attack action hits, once per turn. Taking the Attack action also gives you +10 ft speed until the turn ends.</p>
		{#if canFree}
			<div class="dice" role="radiogroup" aria-label="Die to use">
				<button type="button" role="radio" aria-checked={!free} disabled={left < 1} onclick={() => (free = false)}>
					<b>{die}</b><span>Bardic Inspiration, {left} left</span>
				</button>
				<button type="button" role="radio" aria-checked={free} onclick={() => (free = true)}><b>d6</b><span>Master's Flourish, free</span></button>
			</div>
		{:else}
			<p class="cost">Spends a Bardic Inspiration {die}, {left} left</p>
		{/if}
		<div class="ways">
			{#each FLOURISHES as f (f.key)}
				<button type="button" disabled={!free && left < 1} onclick={() => pick(f.key)}>
					<b>{f.name}</b>
					<span>{f.text}</span>
				</button>
			{/each}
		</div>
	{/if}
</Sheet>

<style>
	h2 {
		font-size: 22px;
	}

	.sub,
	.cost {
		margin-top: 4px;
		font-size: 14px;
		color: var(--color-text-muted);
	}

	.cost {
		margin-top: 8px;
		font-weight: 700;
		color: var(--color-text);
	}

	.back {
		margin: -6px 0 8px -4px;
		height: 36px;
		padding: 0 4px;
		border: 0;
		background: transparent;
		color: var(--color-accent);
		font-weight: 800;
	}

	.dice,
	.ways,
	.faces {
		display: grid;
		gap: 8px;
		margin-top: 12px;
	}

	.dice {
		grid-template-columns: 1fr 1fr;
	}

	.faces {
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}

	.dice button,
	.ways button {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 2px;
		height: auto;
		padding: 10px 14px;
		border-radius: 14px;
		border: 1.5px solid var(--color-border-strong);
		background: var(--color-surface-raised);
		color: var(--color-text);
		font-weight: 400;
		text-align: left;
	}

	.dice button[aria-checked='true'] {
		border-color: var(--color-accent);
		background: var(--color-current-bg);
	}

	b {
		font-size: 17px;
		font-weight: 800;
	}

	.dice span,
	.ways span {
		font-size: 13px;
		line-height: 1.4;
		color: var(--color-text-muted);
	}

	.faces button {
		height: 60px;
		padding: 0;
		border-radius: 14px;
		border: 1px solid var(--color-border);
		background: var(--color-surface-raised);
		color: var(--color-text);
		font-family: var(--font-display);
		font-size: 24px;
		font-weight: 800;
	}

	button:disabled {
		opacity: 0.45;
	}
</style>
