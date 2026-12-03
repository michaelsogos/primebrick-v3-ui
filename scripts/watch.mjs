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

try {
	watch(DIST, { recursive: true }, () => {
		clearTimeout(timer);
		timer = setTimeout(applyFix, 400);
	});
} catch {
	// dist missing at startup — the first build creates it; the fix runs on
	// the first change burst afterwards anyway.
	console.log('[ui-watch] dist not present yet — fix will apply after first build');
}
console.log('[ui-watch] svelte-package --watch + vendor-depth-fix supervision active');
