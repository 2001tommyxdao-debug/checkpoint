import { useEffect, useState } from "react";

/**
 * A media query you can trust during render.
 *
 * Several components used to read `window.matchMedia(...)` inline in the
 * render body. On the server `window` is undefined, so the expression fell
 * through to the desktop branch and the server HTML shipped the wide layout
 * to every phone. It also never updated on rotate or resize, because nothing
 * was listening.
 *
 * Starts false so server and first client render agree (no hydration
 * mismatch), then corrects on mount and follows the viewport after that.
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [query]);

  return matches;
}

/** The one breakpoint this app actually branches on. */
export function useIsSmall(): boolean {
  return useMediaQuery("(max-width: 640px)");
}
