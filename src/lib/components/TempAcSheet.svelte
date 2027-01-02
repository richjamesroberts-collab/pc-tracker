<script lang="ts">
	import { untrack } from 'svelte';
	import Sheet from './Sheet.svelte';
	import { session } from '$lib/session.svelte';
	import { signedMod } from '$lib/rules/abilities';
	import type { Character } from '$lib/types';

	let { open, ac, onclose, onset }: {
		open: boolean;
		/** The AC showing on Vitals: the character's, or their Wild Shape form's. */
		ac: number;
		onclose: () => void;
		/** After temp AC goes up, to act it out. */
		onset?: () => void;
	} = $props();

	const LIMIT = 20;
	const COMMON = [
		{ n: 2, label: 'Shield of Faith, half cover' },
		{ n: 5, label: 'Shield spell, ¾ cover' }
	];

	const c = $derived(session.character as Character);
	let temp = $state(0);

	// Seed when the sheet opens, so Undo underneath doesn't overwrite what's picked.
	$effect(() => {
		if (!open) return;
		untrack(() => (temp = c.acAdjust));
	});

	const step = (n: number) => (temp = Math.min(LIMIT, Math.max(-LIMIT, temp + n)));

	function set(next: number) {
		const before = c.acAdjust;
		if (next !== before) {
			session.mutate(next ? `Temp AC ${signedMod(next)}` : 'Temp AC cleared', (d) => (d.acAdjust = next));
			if (next > before) onset?.();
		}
		onclose();
	}
</script>

<Sheet {open} {onclose} label="Temp AC">
	<h2>Temp AC</h2>
	<p class="muted">A bonus on top of your AC until you clear it or take a long rest. If you have more than one, set the total.</p>

	<div class="row">
		<button type="button" aria-label="Lower temp AC by 1" disabled={temp <= -LIMIT} onclick={() => step(-1)}>−</button>
		<output aria-live="polite">{signedMod(temp)}</output>
		<button type="button" aria-label="Raise temp AC by 1" disabled={temp >= LIMIT} onclick={() => step(1)}>+</button>
	</div>
	<p class="preview">AC {ac}{temp !== c.acAdjust ? ` → ${Math.max(0, ac + temp - c.acAdjust)}` : ''}</p>

	<div class="common">
		{#each COMMON as q (q.n)}
			<button type="button" aria-pressed={temp === q.n} onclick={() => (temp = q.n)}><b>{signedMod(q.n)}</b><span>{q.label}</span></button>
		{/each}
	</div>

	<button type="button" class="save" disabled={temp === c.acAdjust} onclick={() => set(temp)}>Set temp AC</button>
	{#if c.acAdjust}
		<button type="button" class="clear" onclick={() => set(0)}>Clear temp AC</button>
	{/if}
</Sheet>

<style>
	h2 {
		font-size: 22px;
	}

	.muted {
		margin-top: 2px;
		font-size: 14px;
		color: var(--color-text-muted);
	}

	.row {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr) 64px;
		align-items: center;
		gap: 10px;
		margin-top: 14px;
	}

	.row button {
		height: 64px;
		border-radius: 16px;
		border: 1.5px solid var(--color-accent);
		background: var(--color-surface);
		color: var(--color-accent);
		font-size: 28px;
		font-weight: 800;
	}

	output {
		text-align: center;
		font-family: var(--font-display);
		font-size: 52px;
		font-weight: 900;
		line-height: 1;
		font-variant-numeric: tabular-nums;
		color: var(--color-accent);
	}

	.preview {
		margin-top: 8px;
		text-align: center;
		font-size: 14px;
		color: var(--color-text-muted);
	}

	.common {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
		margin-top: 12px;
	}

	.common button {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		height: auto;
		min-height: 60px;
		padding: 8px;
		border-radius: 14px;
		border: 1.5px solid var(--color-border-strong);
		background: var(--color-surface-raised);
		color: var(--color-text);
	}

	.common button[aria-pressed='true'] {
		border-color: var(--color-accent);
	}

	.common b {
		font-size: 18px;
		font-weight: 900;
	}

	.common span {
		font-size: 12px;
		font-weight: 600;
		color: var(--color-text-muted);
	}

	.save,
	.clear {
		width: 100%;
		margin-top: 14px;
		border-radius: 14px;
		font-weight: 800;
	}

	.save {
		height: 52px;
		border: 0;
		background: var(--color-accent);
		color: var(--color-on-accent);
		font-size: 16px;
	}

	button:disabled {
		opacity: 0.45;
	}

	.clear {
		height: 46px;
		margin-top: 8px;
		border: 1.5px solid var(--color-border-strong);
		background: var(--color-surface);
		color: var(--color-text);
	}
</style>
