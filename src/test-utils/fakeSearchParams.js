import { useMemo, useSyncExternalStore } from "react";

// Imita o useSearchParams do Next: acompanha pushState, replaceState e o Voltar.
const listeners = new Set();
const notify = () => listeners.forEach((listener) => listener());

["pushState", "replaceState"].forEach((method) => {
  const original = window.history[method];
  window.history[method] = function patched(...args) {
    original.apply(this, args);
    notify();
  };
});
window.addEventListener("popstate", notify);

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSearchParams() {
  const search = useSyncExternalStore(subscribe, () => window.location.search);
  return useMemo(() => new URLSearchParams(search), [search]);
}
