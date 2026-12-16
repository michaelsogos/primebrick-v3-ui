<script lang="ts">
	/**
	 * SplitPaneView — resizable multi-pane layout primitive.
	 *
	 * Thin DOM shell over `split-pane-logic.ts` (the pure algebra: clamping,
	 * proportional redistribution, last-visible protection). Panes size by
	 * flex-grow proportion so the drag handles never distort the percentages.
	 *
	 * - `sizes` is bindable and updates LIVE during the drag; `oncommit`
	 *   fires once at drag end (and on keyboard resize) — persistence hooks
	 *   there, never per-frame.
	 * - Keyboard: arrows on the focused handle move the split by one step.
	 * - Collapsed panes (size 0) render display:none — content is unmounted
	 *   visually but the snippet instance is not destroyed.
	 *
	 * Drag positions are tracked manually (last-pointer diff) rather than
	 * `movementX/Y` — uniform behavior across browsers under pointer capture.
	 */
	import type { Snippet } from 'svelte';
	import { cn } from '../../utils/index.js';
	import { applyDrag, type PaneSpec } from './split-pane-logic.js';

	let {
		sizes = $bindable(),
		specs,
		panes,
		direction = 'horizontal',
		oncommit,
		class: className,
	}: {
		sizes: number[];
		specs: PaneSpec[];
		panes: Snippet[];
		direction?: 'horizontal' | 'vertical';
		oncommit?: (sizes: number[]) => void;
		class?: string;
	} = $props();

	const horizontal = $derived(direction === 'horizontal');
	const KEYBOARD_STEP = 2;

	let groupEl: HTMLElement | undefined = $state();
	let activeDrag: { handle_index: number; pointer_id: number; last_pos: number } | null = $state(null);

	function groupSizePx(): number {
		if (!groupEl) return 0;
		return horizontal ? groupEl.clientWidth : groupEl.clientHeight;
	}

	function dragState() {
		return { sizes, collapsed: sizes.map((v) => v === 0), restore: sizes.map(() => null) };
	}

	function handlePointerDown(event: PointerEvent, handleIndex: number) {
		if (event.button !== 0) return;
		const handle = event.currentTarget as HTMLElement;
		handle.setPointerCapture(event.pointerId);
		activeDrag = {
			handle_index: handleIndex,
			pointer_id: event.pointerId,
			last_pos: horizontal ? event.clientX : event.clientY,
		};
		event.preventDefault();
	}

	function handlePointerMove(event: PointerEvent) {
		if (!activeDrag || event.pointerId !== activeDrag.pointer_id) return;
		const total = groupSizePx();
		if (total <= 0) return;
		const pos = horizontal ? event.clientX : event.clientY;
		const deltaPx = pos - activeDrag.last_pos;
		if (deltaPx === 0) return;
		activeDrag.last_pos = pos;
		const deltaPercent = (deltaPx / total) * 100;
		sizes = applyDrag(dragState(), activeDrag.handle_index, deltaPercent, specs).sizes;
	}

	function handlePointerUp(event: PointerEvent) {
		if (!activeDrag || event.pointerId !== activeDrag.pointer_id) return;
		activeDrag = null;
		oncommit?.(sizes);
	}

	function handleKeydown(event: KeyboardEvent, handleIndex: number) {
		const forward = horizontal ? event.key === 'ArrowRight' : event.key === 'ArrowDown';
		const backward = horizontal ? event.key === 'ArrowLeft' : event.key === 'ArrowUp';
		if (!forward && !backward) return;
		event.preventDefault();
		const delta = forward ? KEYBOARD_STEP : -KEYBOARD_STEP;
		sizes = applyDrag(dragState(), handleIndex, delta, specs).sizes;
		oncommit?.(sizes);
	}

	function currentValue(handleIndex: number): number {
		return Math.round(sizes[handleIndex] ?? 0);
	}
</script>

<div
	bind:this={groupEl}
	class={cn('flex h-full w-full overflow-hidden', horizontal ? 'flex-row' : 'flex-col', className)}
	data-split-pane-group
	data-testid="split-pane-group"
>
	{#each panes as pane, i (i)}
		{#if i > 0}
			<!-- role="separator" + tabindex IS the WAI-ARIA window-splitter pattern:
			     a focusable separator inside a split view is an interactive widget
			     per spec, so the a11y rule firing here is a documented false positive. -->
			<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
			<div
				role="separator"
				aria-orientation={horizontal ? 'vertical' : 'horizontal'}
				aria-valuenow={currentValue(i - 1)}
				aria-valuemin={specs[i - 1]?.min ?? 0}
				aria-valuemax={specs[i - 1]?.max ?? 100}
				tabindex="0"
				class={cn(
					'group/handle relative z-10 shrink-0 touch-none outline-none',
					horizontal ? 'w-1 cursor-col-resize -mx-0.5' : 'h-1 cursor-row-resize -my-0.5',
				)}
				data-testid={`split-pane-handle-${i - 1}`}
				onpointerdown={(e) => handlePointerDown(e, i - 1)}
				onpointermove={handlePointerMove}
				onpointerup={handlePointerUp}
				onpointercancel={handlePointerUp}
				onkeydown={(e) => handleKeydown(e, i - 1)}
			>
				<div
					class={cn(
						'absolute bg-border transition-colors group-hover/handle:bg-primary/50 group-focus-visible/handle:bg-primary/60',
						horizontal ? 'inset-y-0 left-1/2 w-px -translate-x-1/2' : 'inset-x-0 top-1/2 h-px -translate-y-1/2',
					)}
				></div>
			</div>
		{/if}
		<div
			class={cn('min-h-0 min-w-0 overflow-hidden', sizes[i] === 0 && 'hidden')}
			style:flex-grow={sizes[i]}
			style:flex-basis="0"
			data-testid={`split-pane-pane-${i}`}
		>
			{@render pane()}
		</div>
	{/each}
</div>
