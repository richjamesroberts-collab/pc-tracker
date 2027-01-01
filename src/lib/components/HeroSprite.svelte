<script lang="ts">
	import { untrack } from 'svelte';
	import { PLAIN_LOOK, type HeroAct, type HeroGear, type HeroLook, type Layer } from '$lib/sprite';
	import { HERO_H, HERO_W, gearImages } from '$lib/hero-draw';
	import { keepHeroArt, loadAll, paintHero, silhouette } from '$lib/hero-art';

	/**
	 * The hero as the character looks, in what it has on; whatever goes on flashes in. `act` plays a moment (a hit, a
	 * swing, a cast) with a comic-book effect, `down` lays it out flat and `song` wraps it in Bladesong. `height` is in
	 * pixels; lying down, it's the length.
	 */
	let {
		gear,
		look = PLAIN_LOOK,
		height = 240,
		label,
		act = null,
		down = false,
		song = false
	}: { gear: HeroGear; look?: HeroLook; height?: number; label: string; act?: HeroAct | null; down?: boolean; song?: boolean } = $props();

	const width = $derived((height * HERO_W) / HERO_H);
	const BURST = '0,-118 24,-52 84,-84 58,-24 124,-8 62,24 92,88 28,58 4,122 -24,58 -86,90 -58,26 -122,10 -58,-22 -88,-82 -26,-54';
	const STAR = '0,-30 7,-7 30,0 7,7 0,30 -7,7 -30,0 -7,-7';
	const CROSS = '-8,-24 8,-24 8,-8 24,-8 24,8 8,8 8,24 -8,24 -8,8 -24,8 -24,-8 -8,-8';
	const RISING = [
		{ x: 60, y: 470, d: 0 },
		{ x: 372, y: 420, d: 90 },
		{ x: 110, y: 250, d: 180 },
		{ x: 340, y: 210, d: 60 },
		{ x: 30, y: 340, d: 240 },
		{ x: 400, y: 560, d: 150 }
	];

	let view = $state<HTMLCanvasElement>();
	let blink = $state<HTMLCanvasElement>();
	let flash = $state<HTMLCanvasElement>();
	/** The hero as last drawn; stays up while the next one loads. */
	let painted = $state.raw<HTMLCanvasElement>();
	/** Goes up when the signal comes back, to load what couldn't be. */
	let tries = $state(0);

	// The character is copied on every change, so compare what it looks like, not the objects.
	const key = $derived(JSON.stringify([gear, look]));

	function show(el: HTMLCanvasElement | undefined, from: HTMLCanvasElement) {
		const c = el?.getContext('2d');
		c?.clearRect(0, 0, HERO_W, HERO_H);
		c?.drawImage(from, 0, 0);
	}

	$effect(() => {
		void key;
		void tries;
		let stale = false;
		const [g, l] = untrack(() => [$state.snapshot(gear) as HeroGear, $state.snapshot(look) as HeroLook]);
		paintHero(g, l).then(
			(el) => {
				if (stale) return;
				painted = el;
				void flashNew(g, l);
				void keepHeroArt([l]);
			},
			() => {}
		);
		return () => (stale = true);
	});

	$effect(() => {
		if (view && painted) show(view, painted);
	});

	// The whole figure blinks the moment's colour.
	$effect(() => {
		if (blink && painted && act) show(blink, silhouette([painted], act.tint.replace('--color-', '')));
	});

	// What it had on last time, to tell what's new (nothing flashes when the screen opens). Armor counts by kind.
	let seen: Set<string> | null = null;
	let flashing = $state(0);
	const name = (l: Layer, g: HeroGear) => (l === 'armor' ? `armor:${g.armor}` : l);

	async function flashNew(g: HeroGear, l: HeroLook) {
		const fresh = seen ? g.layers.filter((x) => !seen!.has(name(x, g))) : [];
		seen = new Set(g.layers.map((x) => name(x, g)));
		if (!fresh.length) return;
		show(flash, silhouette(await loadAll(gearImages(g, l, fresh)), 'px-flash'));
		flashing++;
	}

	$effect(() => {
		if (!flashing) return;
		flash?.animate([{ opacity: 0 }, { opacity: 0.9, offset: 0.15 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' });
	});
</script>

<svelte:window ononline={() => tries++} />

<div class="hero" class:down class:song role="img" aria-label={label} style:--h="{height}px" style:--w="{width}px" style:--tint={act ? `var(${act.tint})` : undefined}>
	<div class="figure">
		<span class="shadow" aria-hidden="true"></span>
		{#key act?.n}
			<div class="pose {act?.pose ?? ''}">
				<div class:breathe={!down}>
					<canvas class="view" bind:this={view} width={HERO_W} height={HERO_H} aria-hidden="true"></canvas>
					<canvas class="over flash" bind:this={flash} width={HERO_W} height={HERO_H} aria-hidden="true"></canvas>
					{#if act}<canvas class="over blink" bind:this={blink} width={HERO_W} height={HERO_H} aria-hidden="true"></canvas>{/if}
				</div>
			</div>
			{#if act}
				<svg class="fx {act.pose}" viewBox="0 0 {HERO_W} {HERO_H}" aria-hidden="true">
					<g transform="translate(0 {look.race.short ? 90 : 0})">
						{#if act.pose === 'hit'}
							<g transform="translate(218 250)"><polygon class="ink burst" points={BURST} /><polygon class="burst inner" points={BURST} /></g>
						{:else if act.pose === 'swing'}
							<path class="ink slash" d="M350 90 C 190 60, 20 210, 24 520 C 60 300, 190 170, 350 90 Z" />
						{:else if act.pose === 'shoot'}
							<g class="arrow"><path class="ink" d="M150 262 H330 V244 L392 272 L330 300 V282 H150 L128 300 H108 L128 272 L108 244 H128 Z" /></g>
						{:else if act.pose === 'temp'}
							<ellipse class="ward" cx="218" cy="350" rx="190" ry="330" />
						{:else if act.pose === 'rest'}
							<text class="ink zed" x="300" y="150">Z</text><text class="ink zed second" x="360" y="90">Z</text>
						{:else}
							{#each RISING as s, i (i)}
								<g transform="translate({s.x} {s.y})">
									<polygon class="ink rise" points={act.pose === 'heal' ? CROSS : STAR} style:animation-delay="{s.d}ms" />
								</g>
							{/each}
						{/if}
					</g>
				</svg>
			{/if}
		{/key}
	</div>
</div>

<style>
	.hero {
		position: relative;
		flex-shrink: 0;
		width: var(--w);
		height: var(--h);
	}

	.figure {
		position: absolute;
		left: 0;
		top: 0;
		width: var(--w);
		height: var(--h);
	}

	.shadow {
		position: absolute;
		left: 22%;
		bottom: -0.5%;
		width: 56%;
		height: 4.5%;
		border-radius: 50%;
		background: var(--color-px-outline);
		opacity: 0.25;
	}

	canvas {
		display: block;
		width: var(--w);
		height: var(--h);
	}

	.view {
		position: relative;
		filter: drop-shadow(1px 0 0 var(--color-stage-line)) drop-shadow(-1px 0 0 var(--color-stage-line)) drop-shadow(0 1px 0 var(--color-stage-line))
			drop-shadow(0 -1px 0 var(--color-stage-line));
	}

	.over {
		position: absolute;
		inset: 0;
		opacity: 0;
		pointer-events: none;
	}

	/* Bladesong: a slow glow around the figure. */
	.song .pose {
		animation: song 2.4s ease-in-out infinite alternate;
	}

	@keyframes song {
		from {
			filter: drop-shadow(0 0 2px var(--color-spell-edge)) drop-shadow(0 0 4px var(--color-spell-edge));
		}
		to {
			filter: drop-shadow(0 0 3px var(--color-spell-edge)) drop-shadow(0 0 10px var(--color-spell-edge));
		}
	}

	/* Flat on the floor at 0 hit points. */
	.down {
		width: var(--h);
		height: calc(var(--w) * 0.72);
	}

	.down .figure {
		left: 50%;
		top: 50%;
		transform: translate(-50%, -50%) rotate(-90deg);
	}

	.down .view {
		filter: grayscale(0.75) drop-shadow(0 0 1px var(--color-stage-line));
		opacity: 0.9;
	}

	.down .shadow,
	.down .fx {
		display: none;
	}

	.breathe {
		transform-origin: 50% 100%;
		animation: breathe 3.4s ease-in-out infinite;
	}

	@keyframes breathe {
		50% {
			transform: scaleY(1.012);
		}
	}

	/* Moments: the whole figure moves, from the feet. */
	.pose {
		transform-origin: 50% 96%;
	}

	.pose.hit {
		animation: hit 0.5s ease-out;
	}

	.pose.heal,
	.pose.use {
		animation: hop 0.7s ease-out;
	}

	.pose.temp {
		animation: brace 0.6s ease-out;
	}

	.pose.swing {
		animation: swing 0.55s ease-out;
	}

	.pose.shoot {
		animation: shoot 0.6s ease-out;
	}

	.pose.cast {
		animation: lift 0.9s ease-in-out;
	}

	.pose.rest {
		animation: sink 1.1s ease-in-out;
	}

	@keyframes hit {
		15% {
			transform: translateX(-5%) rotate(-7deg);
		}
		45% {
			transform: translateX(3%) rotate(3deg);
		}
		70% {
			transform: translateX(-1%) rotate(-1deg);
		}
	}

	@keyframes hop {
		20% {
			transform: scale(1.03, 0.96);
		}
		50% {
			transform: translateY(-4%) scale(0.99, 1.02);
		}
		80% {
			transform: scale(1.02, 0.98);
		}
	}

	@keyframes brace {
		30% {
			transform: scale(1.05, 0.95);
		}
		65% {
			transform: scale(0.99, 1.02);
		}
	}

	@keyframes swing {
		20% {
			transform: rotate(5deg);
		}
		45% {
			transform: translateX(4%) rotate(-9deg);
		}
		70% {
			transform: translateX(2%) rotate(-4deg);
		}
	}

	@keyframes shoot {
		25% {
			transform: translateX(-2%) rotate(-3deg);
		}
		40% {
			transform: translateX(-4%) rotate(-5deg);
		}
	}

	@keyframes lift {
		35%,
		65% {
			transform: translateY(-4%);
		}
	}

	@keyframes sink {
		50% {
			transform: translateY(1%) scale(1.03, 0.95);
		}
	}

	.blink {
		animation: blink 0.6s ease-out;
	}

	@keyframes blink {
		0% {
			opacity: 0.85;
		}
		30% {
			opacity: 0;
		}
		45% {
			opacity: 0.6;
		}
		100% {
			opacity: 0;
		}
	}

	/* Comic-book effects: flat colour with an ink line. */
	.fx {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
	}

	.ink {
		fill: var(--tint);
		stroke: var(--color-px-outline);
		stroke-width: 8;
		stroke-linejoin: round;
		paint-order: stroke;
	}

	.fx * {
		transform-box: fill-box;
	}

	.burst {
		transform-origin: center;
		opacity: 0;
		animation: burst 0.5s ease-out;
	}

	.burst.inner {
		fill: var(--color-px-flash);
		scale: 0.55;
	}

	@keyframes burst {
		0% {
			opacity: 1;
			transform: scale(0.3) rotate(-20deg);
		}
		35%,
		60% {
			opacity: 1;
			transform: scale(1);
		}
		100% {
			opacity: 0;
			transform: scale(1.15);
		}
	}

	.slash {
		transform-origin: 100% 0;
		opacity: 0;
		animation: slash 0.45s ease-out 0.1s;
	}

	@keyframes slash {
		0% {
			opacity: 1;
			transform: rotate(-60deg) scale(0.6);
		}
		60% {
			opacity: 1;
			transform: none;
		}
		100% {
			opacity: 0;
			transform: rotate(8deg);
		}
	}

	.arrow {
		opacity: 0;
		animation: arrow 0.45s ease-in 0.2s;
	}

	@keyframes arrow {
		0%,
		70% {
			opacity: 1;
		}
		0% {
			transform: none;
		}
		100% {
			opacity: 0;
			transform: translateX(420px);
		}
	}

	.ward {
		fill: var(--tint);
		fill-opacity: 0.18;
		stroke: var(--tint);
		stroke-width: 12;
		transform-origin: center;
		opacity: 0;
		animation: ward 0.8s ease-out;
	}

	@keyframes ward {
		0% {
			opacity: 0;
			transform: scale(0.6);
		}
		40% {
			opacity: 1;
			transform: scale(1);
		}
		100% {
			opacity: 0;
			transform: scale(1.06);
		}
	}

	.rise {
		transform-origin: center;
		opacity: 0;
		animation: rise 0.8s ease-out both;
	}

	@keyframes rise {
		0% {
			opacity: 0;
			transform: translateY(60px) scale(0.4);
		}
		30% {
			opacity: 1;
			transform: translateY(0) scale(1.1);
		}
		100% {
			opacity: 0;
			transform: translateY(-130px) scale(0.8);
		}
	}

	.zed {
		font-family: var(--font-display);
		font-size: 110px;
		font-weight: 900;
		opacity: 0;
		animation: zed 1s ease-out both;
	}

	.zed.second {
		font-size: 80px;
		animation-delay: 0.25s;
	}

	@keyframes zed {
		0% {
			opacity: 0;
			transform: translateY(40px);
		}
		30% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translateY(-50px);
		}
	}

	/* Keeps the coloured blink, which says what happened without moving. */
	@media (prefers-reduced-motion: reduce) {
		.breathe,
		.pose {
			animation: none !important;
		}

		.song .pose {
			filter: drop-shadow(0 0 3px var(--color-spell-edge)) drop-shadow(0 0 7px var(--color-spell-edge));
		}

		.fx {
			display: none;
		}
	}
</style>
