import { toDisplayString } from '../utils/format-date.js';
/**
 * Template interpolator with nested path support.
 * Accepts dot notation for nested paths, e.g. `${user.name}`, `${org.display_name}`.
 * If a path does not exist, the original placeholder is returned.
 *
 * Moved verbatim from fe-v3 `$lib/template-interpolate` (Batch E2) — the
 * served `display_name` template resolution is entity-op machinery, and
 * remote pages must reach it through the vendor plane.
 */
export function interpolateTemplate(template: string, data: Record<string, unknown>): string {
  return template.replace(/\$\{([\w.]+)\}/g, (match: string, path: string) => {
    const value = path.split('.').reduce<unknown>((acc: unknown, key: string) => {
      if (acc && typeof acc === 'object') {
        return (acc as Record<string, unknown>)[key];
      }
      return undefined;
    }, data);

    return value !== undefined && value !== null ? toDisplayString(value) : match;
  });
}
