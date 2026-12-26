"use client";

import { useSyncExternalStore } from "react";

/** Every view choice, with the default first. */
export const VIEW_OPTIONS = {
  size: ["medium", "small", "large"],
  shape: ["original", "square"],
  group: ["month", "day", "year"],
  order: ["newest", "oldest"],
} as const;

export type ViewPrefs = { [K in keyof typeof VIEW_OPTIONS]: (typeof VIEW_OPTIONS)[K][number] };

const KEY = "memo-view";
const CHANGED = "memo:view";

/** Reads saved choices. Anything missing or unknown falls back to the default. */
export function parseViewPrefs(raw: string | null): ViewPrefs {
  let saved: Record<string, unknown> = {};
  try {
    saved = Object(JSON.parse(raw ?? "{}"));
  } catch {
    // Broken data counts as nothing saved.
  }
  const pick = <T extends string>(options: readonly T[], value: unknown) =>
    options.find((o) => o === value) ?? options[0];
  return {
    size: pick(VIEW_OPTIONS.size, saved.size),
    shape: pick(VIEW_OPTIONS.shape, saved.shape),
    group: pick(VIEW_OPTIONS.group, saved.group),
    order: pick(VIEW_OPTIONS.order, saved.order),
  };
}

const DEFAULTS = parseViewPrefs(null);
let cached: { raw: string | null; prefs: ViewPrefs } = { raw: null, prefs: DEFAULTS };

// React needs the same object back until something changes.
function read() {
  const raw = localStorage.getItem(KEY);
  if (raw !== cached.raw) cached = { raw, prefs: parseViewPrefs(raw) };
  return cached.prefs;
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

export function setViewPrefs(patch: Partial<ViewPrefs>) {
  localStorage.setItem(KEY, JSON.stringify({ ...read(), ...patch }));
  window.dispatchEvent(new Event(CHANGED));
}

export const useViewPrefs = () => useSyncExternalStore(subscribe, read, () => DEFAULTS);
