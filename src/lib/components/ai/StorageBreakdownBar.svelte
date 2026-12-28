<script lang="ts">
  /**
   * StorageBreakdownBar — the canonical stacked horizontal bar that
   * attributes every byte of a usage/quota pair to exactly one segment.
   *
   * Domain-neutral by construction (user ratification 2026-12-28, drivex
   * lane): the component knows NOTHING about what is being measured —
   * segments arrive as data (`{key, label, bytes, color}` with the label
   * already translated by the caller) and the "used of quota" text arrives
   * composed. The percentage is internal because it is pure math. Known
   * consumers:
   *
   *   - AI model cache (ModelCacheSection/ModelCachePanel): cataloged /
   *     orphaned / other cache / other browser data over navigator.storage
   *   - avalon drive quota (fe explorer strip): current files / version
   *     history over the namespace cap — colors flip to the red mirror at
   *     the first alerting threshold (the caller computes, never the bar)
   *
   * Anatomy — every peripheral part can be opted out, the bar itself never
   * (user verbatim: "altrimenti a che serve? è una progress bar"):
   *
   *   [show_used_text ············· show_percentage]   top row
   *   [leading | THE BAR — never optional | trailing]  the stack
   *   [show_legend ···················· legendAction]  bottom row
   *
   * Default is everything ON — a consumer slims the bar by switching parts
   * off, never by forking the component.
   */
  import { formatBytes } from '../../utils/index.js';
  import type { Snippet } from 'svelte';

  export type BreakdownSegment = {
    key: string;
    /** Already-translated legend label — the caller owns the domain copy. */
    label: string;
    bytes: number;
    color: string;
  };

  let {
    usage,
    quota,
    segments,
    used_text,
    compact = false,
    hide_zero_segments = true,
    show_used_text = true,
    show_percentage = true,
    show_legend = true,
    legendAction,
    leading,
    trailing,
  }: {
    usage: number;
    quota: number;
    segments: BreakdownSegment[];
    /** Composed "used of quota" text — the caller owns format and wording. */
    used_text: string;
    /** Compact = thinner bar + smaller legend text (popover variant). */
    compact?: boolean;
    /** Zero-byte segments vanish from bar+legend when true (the AI-cache
     *  original). Consumers whose categories are structurally meaningful —
     *  the drive's current/history pair — pass false: a zero category stays
     *  in the legend reading "0 B" (user verbatim 2026-12-28: "se e' zero
     *  non deve sparire, deve apparire con zero"). */
    hide_zero_segments?: boolean;
    show_used_text?: boolean;
    show_percentage?: boolean;
    show_legend?: boolean;
    /** Optional CTA rendered on the legend row, right-aligned. */
    legendAction?: Snippet;
    /** Optional inline content flanking the bar itself. */
    leading?: Snippet;
    trailing?: Snippet;
  } = $props();

  const visible = $derived(hide_zero_segments ? segments.filter((s) => s.bytes > 0) : segments);
  const usedPct = $derived(quota > 0 ? Math.min(100, (usage / quota) * 100) : 0);
</script>

<div class="space-y-1" data-testid="storage-breakdown-bar">
  {#if show_used_text || show_percentage}
    <div class="flex justify-between {compact ? 'text-[9px]' : 'text-xs'} text-muted-foreground">
      <span>{#if show_used_text}{used_text}{/if}</span>
      <span>{#if show_percentage}{usedPct.toFixed(0)}%{/if}</span>
    </div>
  {/if}
  <div class="flex items-center gap-1.5">
    {#if leading}{@render leading()}{/if}
    <div
      class="{compact ? 'h-1' : 'h-1.5'} w-full rounded-full bg-muted overflow-hidden flex"
    >
      {#each visible as seg (seg.key)}
        {@const w = Math.max(0, Math.min(100, (seg.bytes / quota) * 100))}
        <div
          class="h-full transition-all"
          style="width: {w}%; background-color: {seg.color};"
          title="{seg.label}: {formatBytes(seg.bytes)}"
        ></div>
      {/each}
    </div>
    {#if trailing}{@render trailing()}{/if}
  </div>
  {#if (show_legend && visible.length > 0) || legendAction}
    <div class="flex items-start gap-2">
      <div class="flex flex-1 min-w-0 flex-wrap gap-x-3 gap-y-0.5 {compact ? 'text-[9px]' : 'text-[10px]'} text-muted-foreground">
        {#if show_legend}
          {#each visible as seg (seg.key)}
            <span class="inline-flex items-center gap-1">
              <span class="inline-block size-2 rounded-full" style="background-color: {seg.color};"></span>
              {seg.label} · {formatBytes(seg.bytes)}
            </span>
          {/each}
        {/if}
      </div>
      {#if legendAction}
        <div class="shrink-0">{@render legendAction()}</div>
      {/if}
    </div>
  {/if}
</div>
