"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

interface Ask {
  title: string;
  message?: string;
  action: string;
  danger?: boolean;
  /** Shows a text box, starting with this value. */
  input?: string;
  choices?: { value: string; label: string }[];
  /** Shows a checkbox, off at first. Ticking it swaps in this message and action. */
  option?: { label: string; message: string; action: string };
}

/** What ask resolves with when the option was ticked. */
export const OPTION_ON = "on";

interface Dialogs {
  /** Resolves with the typed or chosen value, "" for a plain yes, OPTION_ON for a yes with the option ticked, null if cancelled. */
  ask: (ask: Ask) => Promise<string | null>;
  notify: (message: string) => void;
}

const Context = createContext<Dialogs | null>(null);
export const useDialogs = () => useContext(Context)!;

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState<(Ask & { resolve: (v: string | null) => void }) | null>(null);
  const [notice, setNotice] = useState("");
  const toast = useRef<HTMLDivElement>(null);

  const ask = useCallback(
    (next: Ask) => new Promise<string | null>((resolve) => setCurrent({ ...next, resolve })),
    [],
  );

  useEffect(() => {
    const node = toast.current;
    if (!notice || !node?.showPopover) return;
    node.showPopover();
    return () => node.hidePopover();
  }, [notice]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  function finish(value: string | null) {
    current?.resolve(value);
    setCurrent(null);
  }

  return (
    <Context.Provider value={{ ask, notify: setNotice }}>
      {children}
      {current && <AskDialog ask={current} onDone={finish} />}
      <div
        ref={toast}
        popover="manual"
        role="status"
        aria-live="polite"
        className="pointer-events-none inset-x-0 top-3 bottom-auto m-0 mx-auto w-fit max-w-[92vw] rounded-full bg-ink px-5 py-2.5 text-sm text-bg shadow-lg"
      >
        {notice}
      </div>
    </Context.Provider>
  );
}

function AskDialog({ ask, onDone }: { ask: Ask; onDone: (value: string | null) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState(ask.input ?? "");
  const [ticked, setTicked] = useState(false);
  const { message, action } = ticked && ask.option ? ask.option : ask;

  useEffect(() => {
    const node = ref.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onDone(null);
      }}
      className="dialog-in m-auto w-[min(92vw,26rem)] rounded-3xl bg-surface p-6 text-ink shadow-2xl backdrop:bg-black/60"
    >
      <h2 className="text-xl font-semibold">{ask.title}</h2>
      {message && <p aria-live="polite" className="mt-2 text-muted">{message}</p>}
      {ask.choices ? (
        <ul className="mt-4 max-h-[45dvh] overflow-y-auto">
          {ask.choices.map((choice) => (
            <li key={choice.value}>
              <button
                className="min-h-11 w-full cursor-pointer rounded-xl px-3 text-left hover:bg-raised"
                onClick={() => onDone(choice.value)}
              >
                {choice.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <form
        className="mt-5"
        onSubmit={(e) => {
          e.preventDefault();
          onDone(ask.input !== undefined ? value.trim() : ticked ? OPTION_ON : "");
        }}
      >
        {ask.option && (
          <label className="mb-5 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-raised px-4 py-3">
            <input
              type="checkbox"
              className="size-5 shrink-0 cursor-pointer accent-danger"
              checked={ticked}
              onChange={(e) => setTicked(e.target.checked)}
              // The checkbox has focus first, so Enter must not confirm by accident.
              onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
            />
            {ask.option.label}
          </label>
        )}
        {ask.input !== undefined && (
          <input
            autoFocus
            required
            maxLength={120}
            aria-label={ask.title}
            className="field mb-5"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-quiet" onClick={() => onDone(null)}>
            Cancel
          </button>
          {!ask.choices && (
            <button type="submit" className={`btn ${ask.danger ? "btn-danger" : "btn-primary"}`}>
              {action}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
