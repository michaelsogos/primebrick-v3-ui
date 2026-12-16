/**
 * Reactive dark/light detection for shiki dual-theming — host-independent:
 * the host signals dark mode with the `.dark` class on documentElement
 * (app.html bootstrap contract). No dependency on any theme library.
 */
export function useShikiDark(): { readonly dark: boolean } {
	let dark = $state(false);
	$effect(() => {
		const el = document.documentElement;
		dark = el.classList.contains('dark');
		const obs = new MutationObserver(() => {
			dark = el.classList.contains('dark');
		});
		obs.observe(el, { attributes: true, attributeFilter: ['class'] });
		return () => obs.disconnect();
	});
	return {
		get dark() {
			return dark;
		},
	};
}
