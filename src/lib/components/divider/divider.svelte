<script lang="ts">
  /**
   * Divider — the ONLY legal divider in every Primebrick surface.
   *
   * Baseline anatomy: the ELT toolbar first-row divider — 1px gradient line,
   * vertical h-6 default, sky→indigo pair at half opacity. Tones reuse the
   * exact color pairs of the border-{tone}-gradient family shared with
   * buttons and bordered dialogs; `muted` is the grey-gradient tone reserved
   * for menu-internal separators. Never a flat color, never an <hr>.
   *
   * The class lookup is static literal text on purpose: host builds scan
   * this package's sources (`@source` in the host tailwind css), so every
   * tone/orientation pair is generated without shipping any custom css —
   * the gradient knowledge lives HERE, not in host stylesheets.
   */
  import { cn } from '../../utils/index.js';
  import type { HTMLAttributes } from 'svelte/elements';

  type DividerTone = 'primary' | 'destructive' | 'warning' | 'info' | 'success' | 'muted';

  let {
    orientation = 'vertical',
    tone = 'primary',
    class: className,
    ...restProps
  }: HTMLAttributes<HTMLDivElement> & {
    orientation?: 'vertical' | 'horizontal';
    tone?: DividerTone;
  } = $props();

  const toneClasses: Record<DividerTone, Record<'vertical' | 'horizontal', string>> = {
    primary: {
      vertical: 'bg-linear-to-b from-sky-400/50 to-indigo-400/50',
      horizontal: 'bg-linear-to-r from-sky-400/50 to-indigo-400/50',
    },
    destructive: {
      vertical: 'bg-linear-to-b from-rose-400/50 to-red-600/50',
      horizontal: 'bg-linear-to-r from-rose-400/50 to-red-600/50',
    },
    warning: {
      vertical: 'bg-linear-to-b from-yellow-300/50 to-yellow-500/50',
      horizontal: 'bg-linear-to-r from-yellow-300/50 to-yellow-500/50',
    },
    info: {
      vertical: 'bg-linear-to-b from-sky-400/50 to-blue-600/50',
      horizontal: 'bg-linear-to-r from-sky-400/50 to-blue-600/50',
    },
    success: {
      vertical: 'bg-linear-to-b from-emerald-400/50 to-emerald-600/50',
      horizontal: 'bg-linear-to-r from-emerald-400/50 to-emerald-600/50',
    },
    muted: {
      vertical: 'bg-linear-to-b from-zinc-400/50 to-zinc-500/50',
      horizontal: 'bg-linear-to-r from-zinc-400/50 to-zinc-500/50',
    },
  };
</script>

<div
  aria-hidden="true"
  data-divider
  data-tone={tone}
  data-orientation={orientation}
  class={cn(
    'shrink-0',
    orientation === 'vertical' ? 'h-6 w-px' : 'h-px w-full',
    toneClasses[tone][orientation],
    className,
  )}
  {...restProps}
></div>
