/**
 * Dev watch for @primebrick/ui — `svelte-package --watch` + postbuild depth fix.
 *
 * Plain `svelte-package --watch` regenerates dist on every src change but NEVER
 * runs the postbuild chain — fix-vendor-depth.mjs in particular. Without it the
 * emitted vendor files keep the src-level `../../../node_modules` depth and
 * every consumer resolution breaks (measured: vite dep-optimizer UNRESOLVED_IMPORT).
 *
 * This wrapper supervises the watch build and re-applies the depth fix after
 * each rebuild burst settles — the rewrite is idempotent, so it is safe to run
 * repeatedly. fe's vite lib-watch plugin observes dist and re-optimizes only
 * when files actually change, so the fix must land in the same burst.
 */
import { spawn } from 'node:child_process';
import { watch } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const DIST = fileURLToPath(new URL('../dist', import.meta.url));

// forward the compiler output — the dev watching ui wants to see rebuild errors
const child = spawn('npx svelte-package --watch', {
	shell: true,
	stdio: 'inherit',
	windowsHide: true
});
child.on('exit', (code) => process.exit(code ?? 1));
process.on('SIGINT', () => { child.kill(); process.exit(0); });
process.on('SIGTERM', () => { child.kill(); process.exit(0); });

let timer = null;
function applyFix() {
	try {
		const out = spawn('node scripts/fix-vendor-depth.mjs', {
			shell: true,
			stdio: 'pipe',
			windowsHide: true,
			cwd: fileURLToPath(new URL('..', import.meta.url))
		});
		out.on('error', () => {});
	} catch {}
}

// Attach-retry: if dist is absent when the watcher starts, watch() throws and
// without retry the depth fix would NEVER run for the process lifetime — the
// exact regression measured on broken consumer typecheck. Retry until attached;
// once attached, the initial watch-build events themselves trigger the fix.
let watcherAttached = false;
function attachWatcher() {
	if (watcherAttached) return;
	try {
		watch(DIST, { recursive: true }, () => {
			clearTimeout(timer);
			timer = setTimeout(applyFix, 400);
		});
		watcherAttached = true;
		// cover the edge where dist existed already-built-broken before this
		// process started and no change events fire: one unconditional pass.
		timer = setTimeout(applyFix, 400);
		console.log('[ui-watch] dist watcher attached');
	} catch {
		setTimeout(attachWatcher, 1000);
	}
}
attachWatcher();
console.log('[ui-watch] svelte-package --watch + vendor-depth-fix supervision active');
