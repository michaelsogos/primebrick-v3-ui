<script lang="ts">
  /**
   * FolderUsersGradientIcon — the shared-with-me drive root glyph.
   *
   * Lucide `folder-users` geometry with the Primebrick gradient treatment
   * (user-ratified design 2026-12-28): the folder OUTLINE is stroked with the
   * amber star-gradient and never filled — the open lucide contour, exactly
   * like stock lucide but gradient. The TWO PEOPLE are the only filled shapes,
   * in two distinct tones for depth: the front person carries the gradient's
   * strongest stop (orange-400 #fb923c), the rear "shadow" person the lightest
   * (amber-400 #fbbf24) — the user-verbatim "punta massima / punta minima".
   *
   * Renders inline SVG (not the lucide wrapper) because per-shape fill/stroke
   * control is needed — stock lucide applies one stroke to every node.
   * Geometry verified against `@lucide/svelte` 1.70.0 `dist/icons/folder-users`.
   * Props follow snake_case per data-model-conventions rule.
   */
  import { cn } from '../../utils/index.js';

  interface Props {
    /** Icon size in pixels. */
    size?: number;
    /** Stroke width of the folder outline. */
    stroke_width?: number;
    /** Additional CSS classes. */
    class?: string;
  }

  let { size = 24, stroke_width = 2, class: className }: Props = $props();

  // Unique gradient ID to avoid collisions when multiple instances are on the same page.
  const gradient_id = `folder-users-grad-${Math.random().toString(36).slice(2, 10)}`;
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke-linecap="round"
  stroke-linejoin="round"
  class={cn('lucide-icon pb-folder-users-gradient', className)}
  aria-hidden="true"
>
  <defs>
    <linearGradient id={gradient_id} x1="0" y1="0" x2="24" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#fbbf24" />
      <stop offset="50%" stop-color="#fb923c" />
      <stop offset="100%" stop-color="#fbbf24" />
    </linearGradient>
  </defs>
  <!-- folder outline: gradient stroke, never filled -->
  <path
    d="M5.254 20H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2V9.255"
    fill="none"
    stroke="url(#{gradient_id})"
    stroke-width={stroke_width}
  />
  <!-- rear shadow person: a COMPLETE filled person in the lightest tip,
       drawn BEFORE the front one — the front person covers her partially
       and what stays visible is the proper filled silhouette. Never fill
       the lucide open partial path: closing a thin open stroke produces a
       sliver that reads as a folder-edge artifact, not a person (measured
       2026-12-28 — user: "non sembra neanche un omino"). Geometry derived
       from the lucide arcs: head circle(17,14,3), shoulders dome centered
       (18,22) r4 — the person shifted (+4,-1) behind the front one. -->
  <circle cx="17" cy="14" r="3" fill="#fbbf24" stroke="none" />
  <path d="M22 22a4 4 0 0 0-8 0" fill="#fbbf24" stroke="none" />
  <!-- front person: strongest tip of the gradient — shoulders dome + head disc -->
  <path d="M17 22a4 4 0 0 0-8 0" fill="#fb923c" stroke="none" />
  <circle cx="13" cy="15" r="3" fill="#fb923c" stroke="none" />
</svg>
