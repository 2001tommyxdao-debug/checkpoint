import { useEffect, useState } from "react";

type Signal<T> = { value: T; subs: Set<() => void> };

export const workingAgentSignal: Signal<string | null> = {
  value: null,
  subs: new Set(),
};
export const eurekaSignal: Signal<string | null> = {
  value: null,
  subs: new Set(),
};
export const statusSignal: Signal<{ text: string; muted: boolean }> = {
  value: { text: "", muted: false },
  subs: new Set(),
};

export function writeSignal<T>(sig: Signal<T>, v: T) {
  sig.value = v;
  sig.subs.forEach((fn) => fn());
}

export function useSignal<T>(sig: Signal<T>): T {
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force((n) => n + 1);
    sig.subs.add(fn);
    return () => {
      sig.subs.delete(fn);
    };
  }, [sig]);
  return sig.value;
}

export const REDUCED =
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;