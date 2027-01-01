/**
 * entity-op — the governed invoker for entity ops, moved from fe-v3
 * `$lib/entity-list` (Batch E2). Platform machinery lives here so remote
 * module pages reach it through the vendor plane; host couplings ride
 * the bridges.
 */
export { runEntityOp, runEntityOpLocal, entityOpState, settleEntityOpConfirm, teardownEntityOpConfirm } from './use-entity-op.svelte.js';
export type { EntityOpChrome, EntityOpFamily, EntityOpScope, EntityOpConfirmRequest, RunEntityOpArgs } from './use-entity-op.svelte.js';
export { findActionEndpoint, fillActionPath, isCustomActionVisible, isCustomActionDisabled } from './action-endpoints.js';
export { entityApiBase, serviceApiPrefix } from './entity-api-paths.js';
export { interpolateTemplate } from './interpolate-template.js';
