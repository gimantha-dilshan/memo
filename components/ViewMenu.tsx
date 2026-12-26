"use client";

import { SlidersHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { setViewPrefs, useViewPrefs, type ViewPrefs } from "@/lib/view-prefs";

const ROWS: { key: keyof ViewPrefs; label: string; options: [value: string, label: string][] }[] = [
  { key: "size", label: "Photo size", options: [["small", "Small"], ["medium", "Medium"], ["large", "Large"]] },
  { key: "shape", label: "Shape", options: [["original", "Original"], ["square", "Square"]] },
  { key: "group", label: "Group by", options: [["day", "Day"], ["month", "Month"], ["year", "Year"]] },
  { key: "order", label: "Show first", options: [["newest", "Newest"], ["oldest", "Oldest"]] },
];

/** How the photo grid looks. Applies to every page and is kept in this browser. */
export default function ViewMenu() {
  const prefs = useViewPrefs();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={root}>
      <button
        ref={button}
        className="icon-btn aria-expanded:bg-raised"
        aria-label="View options"
        title="View options"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <SlidersHorizontal size={20} />
      </button>
      {/* Placed against the page header, so it stays on screen on phones. */}
      {open && (
        <div
          role="group"
          aria-label="View options"
          className="dialog-in absolute top-full right-4 md:right-8 max-h-[70dvh] w-72 space-y-4 overflow-y-auto rounded-3xl border border-line bg-surface p-4 shadow-2xl"
        >
          {ROWS.map(({ key, label, options }) => (
            <fieldset key={key}>
              <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
              <div className="flex rounded-full bg-raised p-1">
                {options.map(([value, text]) => (
                  <label
                    key={value}
                    className="relative grid min-h-10 flex-1 cursor-pointer place-items-center rounded-full text-[15px] font-medium text-muted has-checked:bg-surface has-checked:text-ink has-checked:shadow has-focus-visible:outline-2 has-focus-visible:outline-accent"
                  >
                    <input
                      type="radio"
                      name={`view-${key}`}
                      className="sr-only"
                      checked={prefs[key] === value}
                      onChange={() => setViewPrefs({ [key]: value })}
                    />
                    {text}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      )}
    </div>
  );
}
