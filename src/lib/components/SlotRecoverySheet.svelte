<script lang="ts">
	import Sheet from './Sheet.svelte';
	import { session } from '$lib/session.svelte';
	import { recoverableSlots, recoveryBudget, recoveryCost, type SlotPicks } from '$lib/rules/resources';
	import { ordinal } from '$lib/rules/spellcasting';
	import type { Character } from '$lib/types';

	// Arcane Recovery and Natural Recovery: share out the slot levels among spent slots.

	let { open, name, onclose, onrecover }: { open: boolean; name: string; onclose: () => void; onrecover: (picks: SlotPicks) => void } = $props();

	const c = $derived(session.character as Character);
	let picks = $state<SlotPicks>({});

	$effect(() => {
		if (open) picks = {};
	});

	const budget = $derived(recoveryBudget(c));
	const slots = $derived(recoverableSlots(c));
	const remaining = $derived(budget - recoveryCost(picks));
	const count = $derived(Object.values(picks).reduce((n, x) => n + x, 0));
	const levels = (n: number) => `${n} slot ${n === 1 ? 'level' : 'levels'}`;

	const change = (level: number, n: number) => (picks = { ...picks, [level]: (picks[level] ?? 0) + n });
</script>

<Sheet {open} {onclose} label={name}>
	<h2>{name}</h2>
	<p class="muted">
		When you finish a short rest, choose spent slots to get back: up to {levels(budget)} in total, none above 5th. A 2nd-level slot counts as 2.
	</p>

	{#if !slots.length}
		<p class="none">You have no spent slots to get back.</p>
	{:else}
		<p class="left" aria-live="polite"><b>{remaining}</b> of {levels(budget)} left to share out</p>
		<ul>
			{#each slots as s (s.level)}
				{@const n = picks[s.level] ?? 0}
				<li>
					<span class="what">
						<b>{ordinal(s.level)}-level slots</b>
						<span>{s.left + n} of {s.max} ready{s.level > budget ? ', too high to get back' : ''}</span>
					</span>
					<button type="button" aria-label="One fewer {ordinal(s.level)}-level slot" disabled={!n} onclick={() => change(s.level, -1)}>−</button>
					<output aria-label="{ordinal(s.level)}-level slots to get back">{n}</output>
					<button
						type="button"
						aria-label="One more {ordinal(s.level)}-level slot"
						disabled={n >= s.spent || s.level > remaining}
						onclick={() => change(s.level, 1)}>+</button
					>
				</li>
			{/each}
		</ul>
		<button type="button" class="go" disabled={!count} onclick={() => onrecover(picks)}>
			{count ? `Get back ${count} ${count === 1 ? 'slot' : 'slots'}` : 'Choose slots'}
		</button>
	{/if}
</Sheet>

<style>
	h2 {
		font-size: 22px;
	}

	.muted {
		margin-top: 4px;
		font-size: 14px;
		color: var(--color-text-muted);
	}

	.none {
		margin: 20px 0 8px;
		text-align: center;
		font-weight: 700;
	}

	.left {
		margin-top: 14px;
		font-weight: 700;
	}

	.left b {
		font-family: var(--font-display);
		font-size: 24px;
		font-weight: 900;
		color: var(--color-spell-ink);
	}

	ul {
		margin-top: 8px;
		padding: 0;
		list-style: none;
		border: 1px solid var(--color-border);
		border-radius: 14px;
	}

	li {
		display: flex;
		align-items: center;
		gap: 4px;
		padding: 8px 8px 8px 14px;
	}

	li + li {
		border-top: 1px solid var(--color-border);
	}

	.what {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	.what span {
		font-size: 13px;
		color: var(--color-text-muted);
	}

	li button {
		width: 44px;
		height: 44px;
		padding: 0;
		border-radius: 12px;
		font-size: 22px;
		font-weight: 800;
	}

	output {
		min-width: 32px;
		text-align: center;
		font-family: var(--font-display);
		font-size: 24px;
		font-weight: 900;
		font-variant-numeric: tabular-nums;
	}

	.go {
		width: 100%;
		height: 52px;
		margin-top: 14px;
		border: 0;
		border-radius: 14px;
		background: var(--color-accent);
		color: var(--color-on-accent);
		font-size: 16px;
		font-weight: 800;
	}

	button:disabled {
		opacity: 0.45;
	}
</style>
