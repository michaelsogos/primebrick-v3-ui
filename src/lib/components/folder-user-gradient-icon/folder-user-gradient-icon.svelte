<script lang="ts">
  /**
   * FolderUserGradientIcon — the personal-drive root glyph.
   *
   * Lucide `folder-user` geometry with the Primebrick gradient treatment
   * (user-ratified design 2026-12-28): the folder OUTLINE is stroked with
   * the primary gradient and never filled — the open lucide contour, exactly
   * like stock lucide but gradient. The PERSON inside is the only filled
   * shape: head disc + shoulders dome painted solid with the same gradient.
   *
   * Renders inline SVG (not the lucide wrapper) because per-shape fill/stroke
   * control is needed — stock lucide applies one stroke to every node.
   * Gradient stops match AiIcon: sky-400 → indigo-400 → sky-400.
   *
   * Geometry verified against `@lucide/svelte` 1.70.0 `dist/icons/folder-user`.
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
  const gradient_id = `folder-user-grad-${Math.random().toString(36).slice(2, 10)}`;
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke-linecap="round"
  stroke-linejoin="round"
  class={cn('lucide-icon pb-folder-user-gradient', className)}
  aria-hidden="true"
>
  <defs>
    <linearGradient id={gradient_id} x1="0" y1="0" x2="24" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="50%" stop-color="#818cf8" />
      <stop offset="100%" stop-color="#38bdf8" />
    </linearGradient>
  </defs>
  <!-- folder outline: gradient stroke, never filled -->
  <path
    d="M10.254 20H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2V9.255"
    fill="none"
    stroke="url(#{gradient_id})"
    stroke-width={stroke_width}
  />
  <!-- the person is the only filled shape: shoulders dome + head disc -->
  <path d="M22 22a4 4 0 0 0-8 0" fill="url(#{gradient_id})" stroke="none" />
  <circle cx="18" cy="15" r="3" fill="url(#{gradient_id})" stroke="none" />
</svg>
