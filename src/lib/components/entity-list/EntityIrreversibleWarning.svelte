<script lang="ts">
  import { getT } from '../../bridges.js';
  import { OctagonX } from '@primebrick/ui/vendor/lucide';

  /**
   * Irreversibility banner for entity delete dialogs — renders ONLY when
   * the operation is truly irreversible (purge-family ops). Soft deletes
   * are reversible via restore and must never carry this copy.
   * Anatomy (ratified): destructive-tinted banner with the destructive
   * icon, at the end of the dialog body, after every other input.
   */
  interface EntityIrreversibleWarningProps {
    /** Copy override — defaults to `app.common.delete_confirm`
     *  ("This action cannot be undone."). */
    copy_key?: string;
  }

  let { copy_key }: EntityIrreversibleWarningProps = $props();
  const t = getT();
</script>

<div
  data-testid="op-confirm-irreversible"
  class="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
>
  <OctagonX class="h-4 w-4 shrink-0 text-destructive" />
  <span>{$t(copy_key ?? 'app.common.delete_confirm')}</span>
</div>
