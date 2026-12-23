/**
 * entity-api-paths — the pure string logic of entity API path resolution.
 *
 * Moved verbatim from fe-v3 `$lib/api` (Batch E2). The census (which
 * service owns which entity) is host-owned runtime state: it arrives
 * through the `entityOwnership` bridge bound at host boot. The resolution
 * order is unchanged:
 *
 *   - explicit `service` argument → `/svc/<svc>/api/v1/entities/<entity>`
 *     (the census is NEVER consulted — remotes always ride this path);
 *   - no service → census lookup; unmapped/gateway-owned entities ride
 *     the direct `/api/v1/entities/<entity>` path;
 *   - multi-service entity without explicit service → throw loudly
 *     (construction-time ownership guard — a wrong-schema write is
 *     never a data condition).
 */
import { getEntityOwnership } from '../bridges.js';

const ENTITY_API_PATH = '/api/v1/entities';

/**
 * Construction-time ownership guard — a multi-service entity queried
 * WITHOUT an explicit `service` argument would silently resolve to
 * whichever service registered last (the "emailsender" bug class:
 * CRM sequence deletes/audits landing on a foreign schema). Route
 * context MUST carry the owner — `decl.module`, sibling id strip —
 * so a missing argument here is a programming error, not a data
 * condition: throw loudly instead of returning a wrong-schema guess.
 */
function requireUnambiguous(entity: string, service?: string): void {
  if (service !== undefined) return;
  const ownership = getEntityOwnership();
  if (!ownership) {
    throw new Error(
      `entityApiBase/serviceApiPrefix("${entity}") called without an explicit service ` +
        `in a realm with no ownership census — remotes must thread the owning service ` +
        `from route context (decl.module).`,
    );
  }
  if (ownership.isMultiService(entity)) {
    throw new Error(
      `entityApiBase/serviceApiPrefix("${entity}") called without an explicit service — ` +
        `the entity mounts on multiple services and the census map is last-wins ambiguous. ` +
        `Thread the owning service from route context (decl.module).`,
    );
  }
}

/** Census resolution — the gateway's own registry code ('api') maps to
 *  the direct path: there is no 'api' instance to proxy to, mapping it
 *  to `/svc/api` makes the gateway look up itself and answer 502. */
function proxyService(entity: string): string | undefined {
  const service = getEntityOwnership()?.serviceOf(entity);
  return service === 'api' ? undefined : service;
}

export function entityApiBase(entity: string, service?: string): string {
  requireUnambiguous(entity, service);
  const svc = service ?? proxyService(entity);
  return svc ? `/svc/${svc}/api/v1/entities/${entity}` : `${ENTITY_API_PATH}/${entity}`;
}

/**
 * `/svc/<service>` proxy prefix for service-owned entities; `''` for
 * unmapped. Declared endpoints (`meta.actions[].endpoint.path`, e.g.
 * `/api/v1/actions/<op>`) are service-local — they must ride the same
 * proxy prefix. Single source: the `/api/v1/modules` census.
 */
export function serviceApiPrefix(entity: string, service?: string): string {
  requireUnambiguous(entity, service);
  const svc = service ?? proxyService(entity);
  return svc ? `/svc/${svc}` : '';
}
