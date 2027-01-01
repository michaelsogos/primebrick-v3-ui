<script lang="ts" module>
  // Pre-register all lucide icon modules at build time so Vite can resolve them.
  // `import.meta.glob` produces a map of path → lazy import function that Vite
  // can statically analyze, unlike the previous dynamic `import()` with template
  // literals which Vite could not resolve.
  // The glob is relative to THIS FILE so it resolves into @primebrick/ui's own
  // node_modules in every realm — the FE bundle AND vendored remote chunks
  // (an app-root `/node_modules/...` path would only exist in the FE build).
  // The package root sits at different relative depths depending on the
  // consuming layout: `dist/components/dynamic-icon/` is 3 levels below it,
  // `src/lib/components/dynamic-icon/` is 4. Glob BOTH prefixes and key the
  // map by icon basename — exactly one pattern matches in each layout.
  const iconModules = Object.fromEntries(
    Object.entries({
      ...import.meta.glob('../../../node_modules/@lucide/svelte/dist/icons/*.svelte'),
      ...import.meta.glob('../../../../node_modules/@lucide/svelte/dist/icons/*.svelte'),
    }).map(([path, loader]) => [path.split('/').pop()!.replace(/\.svelte$/, ''), loader]),
  );

  // Raw icon sources (?raw) — composed icons need the lucide `iconData`
  // node tuples to render base + overlay inside ONE svg (a real <mask>
  // must live in the same svg as what it masks).
  const iconRawModules = Object.fromEntries(
    Object.entries({
      ...import.meta.glob('../../../node_modules/@lucide/svelte/dist/icons/*.svelte', {
        query: '?raw',
        import: 'default',
      }),
      ...import.meta.glob('../../../../node_modules/@lucide/svelte/dist/icons/*.svelte', {
        query: '?raw',
        import: 'default',
      }),
    }).map(([path, loader]) => [path.split('/').pop()!.replace(/\.svelte$/, ''), loader]),
  );

  // Cache already-resolved icon components so repeated renders of the same
  // icon name don't re-trigger the dynamic import.
  const iconCache = new Map<string, Promise<any>>();
  const nodesCache = new Map<string, Promise<any>>();

  async function loadIcon(name: string): Promise<any> {
    let mod = iconCache.get(name);
    if (!mod) {
      const loader = iconModules[name];
      if (!loader) {
        console.warn(`[DynamicIcon] Icon "${name}" not found in @lucide/svelte/dist/icons/`);
        return null;
      }
      const loaded = loader().then((m: any) => m.default);
      iconCache.set(name, loaded);
      mod = loaded;
    }
    return mod;
  }

  async function loadIconNodes(name: string): Promise<any> {
    let mod = nodesCache.get(name);
    if (!mod) {
      const loader = iconRawModules[name] as (() => Promise<string>) | undefined;
      if (!loader) {
        console.warn(`[DynamicIcon] Icon "${name}" not found in @lucide/svelte/dist/icons/`);
        return null;
      }
      const loaded = loader().then((src: string) => {
        const m = src.match(/iconData = ({.*?});/s);
        return m ? (extJsonParse<any>(m[1]).node as Array<[string, Record<string, string | number>]>) : null;
      });
      nodesCache.set(name, loaded);
      mod = loaded;
    }
    return mod;
  }

  // Deterministic mask ids — module counter keeps SSR and hydration in
  // sync (same instantiation order → same id sequence).
  let maskSeq = 0;
  export function nextMaskId(): string {
    return `dynicon-mask-${maskSeq++}`;
  }
</script>

<script lang="ts">
  import { cn } from '../../utils/index.js';
  import { COMPOSED_ICONS } from '../../icons/composed-icons.js';
  import { CUSTOM_ICONS } from '../../icons/custom-icons.js';
  import { SEMANTIC_ICONS } from '../../icons/semantic-icons.js';
  import { parseIconName } from '../../icons/icon-qualifiers.js';
  import { BOOTSTRAP_FILE_ICONS } from '../../icons/bootstrap-file-icons.js';

import { extJsonParse } from '@primebrick/core';
  let {
    name,
    size = 16,
    class: className,
    style,
    filled = false,
  }: {
    name: string;
    size?: number;
    class?: string;
    /** Inline style — for colors resolved from option data (token → CSS)
     *  where a Tailwind class cannot be generated. */
    style?: string;
    /** Filled render (`fill="currentColor"`) — same request as the
     *  `:filled` name suffix; sensible only on closed-shape glyphs. */
    filled?: boolean;
  } = $props();

  const parsed = $derived(parseIconName(name, filled));
  // Bootstrap file-type icons (ordine utente verbatim 2027-01-01 notte:
  // representative per-type icons, never the generic lucide outlines — the
  // SAME family the export dialog carries). The bi:name form resolves the
  // raw filled body synchronously from committed data — zero chunk loading,
  // zero build-plugin dependency. Bootstrap anatomy is filled-by-authoring
  // (fill=currentColor inside the body), viewBox 0 0 16 16.
  const bootstrapBody = $derived(parsed.name.startsWith('bi:') ? (BOOTSTRAP_FILE_ICONS[parsed.name.slice(3)] ?? null) : undefined);
  const composed = $derived(COMPOSED_ICONS[parsed.name]);
  const custom = $derived(CUSTOM_ICONS[parsed.name]);
  const semantic = $derived(SEMANTIC_ICONS[parsed.name]);

  let IconComp = $state<any>(null);
  let filledNodes = $state<Array<[string, Record<string, string | number>]> | null>(null);
  let baseNodes = $state<Array<[string, Record<string, string | number>]> | null>(null);
  let overlayNodes = $state<Array<[string, Record<string, string | number>]> | null>(null);
  let missing = $state(false);
  const maskId = nextMaskId();

  // Load the icon component whenever the name changes. A name that has no
  // lucide module is a declaration bug — it must surface visibly (the icon
  // box shows a "?" marker), not collapse into empty space.
  $effect(() => {
    let cancelled = false;
    missing = false;
    if (bootstrapBody !== undefined) {
      // bootstrap path renders synchronously — never touch the lucide glob;
      // a missing key surfaces as the visible "?" marker below.
      IconComp = null;
      missing = bootstrapBody === null;
      return () => { cancelled = true; };
    }
    if (semantic || custom || composed) {
      // Semantic/custom/composed paths render synchronously below — skip
      // the lucide glob entirely.
      IconComp = null;
      if (semantic || custom) return () => { cancelled = true; };
    }
    if (composed) {
      IconComp = null;
      baseNodes = null;
      overlayNodes = null;
      loadIconNodes(composed.base).then((n) => { if (!cancelled) baseNodes = n; });
      if (composed.overlay) {
        loadIconNodes(composed.overlay).then((n) => { if (!cancelled) overlayNodes = n; });
      }
      return () => { cancelled = true; };
    }
    if (parsed.filled) {
      // the ratified filled anatomy (2026-12-28 verbatim: "stroke bianco e
      // fill in quello che è") can never come from a fill attribute on the
      // root svg — that fills EVERY subpath uniformly, the inner glyph
      // becoming an invisible/artifact blob (misura 2027-01-01: il "tick
      // strano" dell'utente). The nodes render split: the first node is the
      // body and takes the color fill, every later node is the inner glyph
      // and takes the white stroke.
      IconComp = null;
      filledNodes = null;
      loadIconNodes(parsed.name).then((n) => {
        if (cancelled) return;
        filledNodes = n;
        missing = n === null;
      });
      return () => { cancelled = true; };
    }
    filledNodes = null;
    loadIcon(parsed.name).then((comp) => {
      if (cancelled) return;
      IconComp = comp;
      missing = comp === null;
    });
    return () => { cancelled = true; };
  });
</script>

{#if bootstrapBody}
  <!-- Bootstrap filetype anatomy — filled shapes byte-exact from the icon
       set authoring: the body carries its own fill=currentColor. -->
  <svg
    viewBox="0 0 16 16"
    width={size}
    height={size}
    fill="currentColor"
    class={cn(className)}
    {style}
  >{@html bootstrapBody}</svg>
{:else if semantic}
  <!-- Semantic icon — self-colored (gradient baked), resolved before
       lucide/composed. The icon's color IS the semantic; the label's
       comes from `SEMANTIC_ICONS[name].color` — never free text. -->
  <semantic.component {size} class={className} {style} />
{:else if custom}
  <!-- Authored glyph — lucide-style single icon drawn from CUSTOM_ICONS
       node tuples (currentColor), resolved before composed icons and
       the lucide glob. -->
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    class={className}
    {style}
  >
    {#each custom as node}
      <svelte:element this={node[0]} {...node[1]} />
    {/each}
  </svg>
{:else if composed}
  {@const badge = Math.max(Math.round(size * 0.55), 8)}
  {@const overlayShape = composed.overlay_nodes ?? overlayNodes}
  {#if baseNodes && overlayShape}
    <!-- ONE svg: the base glyph is masked by the overlay's fattened
         silhouette (black = knockout), so the overlay reads cleanly on
         ANY surface — no painted halo, no background-colored disc. -->
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      class={className}
      {style}
    >
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <g transform={composed.overlay_transform} stroke="black" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
            {#each overlayShape as node}
              <svelte:element this={node[0]} {...node[1]} />
            {/each}
          </g>
        </mask>
      </defs>
      <g mask="url(#{maskId})">
        {#each baseNodes as node}
          <svelte:element this={node[0]} {...node[1]} />
        {/each}
      </g>
      <g transform={composed.overlay_transform}>
        {#each overlayShape as node}
          <svelte:element this={node[0]} {...node[1]} />
        {/each}
      </g>
    </svg>
  {:else}
    <!-- Placeholder while the icon nodes load — keeps layout stable -->
    <span style="display:inline-block;width:{size}px;height:{size}px" class={className}></span>
  {/if}
{:else if filledNodes}
  <!-- filled anatomy ratificata: primo nodo = corpo (fill colore, stroke
       colore per definizione del bordo), nodi interni = glifo bianco mai
       riempito — la spunta/linea si legge sopra il riempimento, mai un
       blob di fill-artifact. -->
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    class={cn(className)}
    {style}
  >
    {#each filledNodes as node, i (i)}
      {#if i === 0}
        <svelte:element this={node[0]} {...{ ...node[1], fill: 'currentColor', stroke: 'currentColor' }} />
      {:else}
        <svelte:element this={node[0]} {...{ ...node[1], fill: 'none', stroke: 'white' }} />
      {/if}
    {/each}
  </svg>
{:else if IconComp}
  <IconComp {size} class={cn(className)} {style} fill="none" />
{:else if missing}
  <span
    role="img"
    aria-label="Icon not found: {name}"
    title="Icon not found: {name}"
    style="display:inline-flex;width:{size}px;height:{size}px;align-items:center;justify-content:center;font-size:{Math.max(
      size - 4,
      8
    )}px;font-weight:700"
    class={cn('rounded-sm border border-dashed border-destructive text-destructive', className)}>?</span
  >
{:else}
  <!-- Placeholder while the icon chunk loads — keeps layout stable -->
  <span style="display:inline-block;width:{size}px;height:{size}px" class={cn(className)}></span>
{/if}
