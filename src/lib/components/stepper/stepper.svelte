<script lang="ts">
	// Vendored-adapted from more-shadcn-svelte stepper (upstream kevwpl/more-shadcn-svelte,
	// MIT) — imports adapted to the primebrick-v3-ui vendor plane.
	import { cn } from '../../utils/index.js';
	import { setStepperContext } from './ctx.js';
	import type { Snippet } from 'svelte';

	let {
		value = $bindable(0),
		orientation = 'horizontal',
		class: className,
		children
	}: {
		value?: number;
		orientation?: 'horizontal' | 'vertical';
		class?: string;
		children: Snippet;
	} = $props();

	setStepperContext({
		activeStep: () => value,
		setStep: (s: number) => {
			value = s;
		},
		orientation: () => orientation
	});
</script>

<div
	data-stepper
	class={cn(
		'flex w-full gap-4',
		orientation === 'vertical' ? 'flex-col' : 'flex-row items-start justify-between',
		className
	)}
>
	{@render children()}
</div>
