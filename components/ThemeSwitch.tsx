"use client";

import { useSyncExternalStore } from "react";

const OPTIONS = ["system", "light", "dark"] as const;
type Theme = (typeof OPTIONS)[number];
const CHANGED = "memo:theme";

function read(): Theme {
  const saved = localStorage.getItem("memo-theme");
  return OPTIONS.find((o) => o === saved) ?? "system";
}

function apply() {
  const theme = read();
  const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

function subscribe(onChange: () => void) {
  const query = matchMedia("(prefers-color-scheme: dark)");
  const update = () => {
    apply();
    onChange();
  };
  query.addEventListener("change", update);
  window.addEventListener(CHANGED, update);
  return () => {
    query.removeEventListener("change", update);
    window.removeEventListener(CHANGED, update);
  };
}

export default function ThemeSwitch() {
  const theme = useSyncExternalStore(subscribe, read, () => "system" as Theme);

  return (
    <div role="radiogroup" aria-label="Theme" className="inline-flex rounded-full bg-raised p-1">
      {OPTIONS.map((option) => (
        <button
          key={option}
          role="radio"
          aria-checked={theme === option}
          className="min-h-10 cursor-pointer rounded-full px-5 font-medium capitalize aria-checked:bg-surface aria-checked:shadow"
          onClick={() => {
            localStorage.setItem("memo-theme", option);
            window.dispatchEvent(new Event(CHANGED));
          }}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
