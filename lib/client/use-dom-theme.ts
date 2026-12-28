import { useSyncExternalStore } from "react";
import { DEFAULT_THEME_PREF, isThemePref, type ThemePref } from "@/lib/theme";

function subscribeTo(attribute: string) {
	return (onChange: () => void): (() => void) => {
		const mo = new MutationObserver(onChange);
		mo.observe(document.documentElement, { attributes: true, attributeFilter: [attribute] });
		return () => mo.disconnect();
	};
}

const subscribePref = subscribeTo("data-theme-pref");

function readPref(): ThemePref {
	const pref = document.documentElement.dataset.themePref;
	return isThemePref(pref) ? pref : DEFAULT_THEME_PREF;
}

/** The live pick — `data-theme-pref` on <html> — which may be `system`. */
export function useThemePref(serverPref: ThemePref = DEFAULT_THEME_PREF): ThemePref {
	return useSyncExternalStore(subscribePref, readPref, () => serverPref);
}
