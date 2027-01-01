<!-- The comic-panel backdrop the hero stands on. Fills its parent, which needs `position: relative`. -->
<span class="backdrop" aria-hidden="true"></span>

<style>
	.backdrop {
		position: absolute;
		inset: 0;
		background: radial-gradient(circle, var(--color-stage-dot) 1.5px, transparent 1.9px) 0 0 / 9px 9px, var(--color-stage);
	}

	.backdrop::after {
		content: '';
		position: absolute;
		inset: auto 0 0;
		height: var(--floor, 32px);
		background: var(--color-stage-floor);
		border-top: 3px solid var(--color-stage-edge);
	}
</style>
