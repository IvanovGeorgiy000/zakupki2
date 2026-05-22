import { useSyncExternalStore } from "react";

const NAVIGATION_EVENT = "app:navigate";

const subscribe = (onStoreChange: () => void) => {
  window.addEventListener("popstate", onStoreChange);
  window.addEventListener(NAVIGATION_EVENT, onStoreChange);

  return () => {
    window.removeEventListener("popstate", onStoreChange);
    window.removeEventListener(NAVIGATION_EVENT, onStoreChange);
  };
};

const getSnapshot = () => window.location.pathname;

export const usePathname = () => useSyncExternalStore(subscribe, getSnapshot, () => "/");

let isNavigationLocked = false;

export const setNavigationLocked = (locked: boolean) => {
  isNavigationLocked = locked;
};

export const getNavigationLocked = () => isNavigationLocked;

export const navigate = (to: string) => {
  if (isNavigationLocked) return;
  if (to === window.location.pathname) return;
  window.history.pushState({}, "", to);
  window.dispatchEvent(new Event(NAVIGATION_EVENT));
};

export const replace = (to: string) => {
  if (isNavigationLocked) return;
  if (to === window.location.pathname) return;
  window.history.replaceState({}, "", to);
  window.dispatchEvent(new Event(NAVIGATION_EVENT));
};
