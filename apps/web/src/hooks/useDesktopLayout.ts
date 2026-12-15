import { useSyncExternalStore } from "react";

const desktopQuery = "(min-width: 64rem)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function getDesktopLayout() {
  return window.matchMedia(desktopQuery).matches;
}

export function useDesktopLayout() {
  return useSyncExternalStore(subscribe, getDesktopLayout, () => false);
}
