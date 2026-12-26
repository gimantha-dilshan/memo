"use client";

import { Check, ChevronDown, ChevronUp, RotateCw, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { MediaItem } from "@/lib/types";
import { mimeTypeOf } from "@/lib/upload/file-info";
import { uploadFile } from "@/lib/upload/upload-file";

const PARALLEL = 3;
/** Sent on window after each finished upload, with the new MediaItem. */
export const UPLOADED_EVENT = "memo:uploaded";

interface Job {
  key: string;
  file: File;
  mimeType: string;
  albumId: string | null;
  sent: number;
  status: "queued" | "uploading" | "done" | "error";
  error?: string;
}

const Context = createContext<(files: Iterable<File>, albumId: string | null) => number>(() => 0);
/** Queues files and returns how many were not photos or videos. */
export const useUpload = () => useContext(Context);

export function UploadProvider({ children }: { children: React.ReactNode }) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [open, setOpen] = useState(true);
  const running = useRef(new Map<string, AbortController>());

  const patch = useCallback((key: string, change: Partial<Job>) => {
    setJobs((list) => list.map((j) => (j.key === key ? { ...j, ...change } : j)));
  }, []);

  const add = useCallback((files: Iterable<File>, albumId: string | null) => {
    let skipped = 0;
    const next: Job[] = [];
    for (const file of files) {
      const mimeType = mimeTypeOf(file);
      if (!mimeType || file.size === 0) skipped++;
      else next.push({ key: crypto.randomUUID(), file, mimeType, albumId, sent: 0, status: "queued" });
    }
    if (next.length) {
      setJobs((list) => [...list, ...next]);
      setOpen(true);
    }
    return skipped;
  }, []);

  // Start queued jobs whenever a slot is free.
  useEffect(() => {
    for (const job of jobs) {
      if (running.current.size >= PARALLEL) break;
      if (job.status !== "queued" || running.current.has(job.key)) continue;
      const controller = new AbortController();
      running.current.set(job.key, controller);

      void (async () => {
        let last = 0;
        try {
          await Promise.resolve();
          patch(job.key, { status: "uploading" });
          const item: MediaItem = await uploadFile(job, controller.signal, (sent) => {
            if (Date.now() - last < 150 && sent < job.file.size) return;
            last = Date.now();
            patch(job.key, { sent });
          });
          running.current.delete(job.key);
          patch(job.key, { status: "done", sent: job.file.size });
          window.dispatchEvent(new CustomEvent(UPLOADED_EVENT, { detail: item }));
        } catch (error) {
          running.current.delete(job.key);
          if (!controller.signal.aborted) {
            patch(job.key, { status: "error", error: (error as Error).message });
          }
        }
      })();
    }
  }, [jobs, patch]);

  const busy = jobs.some((j) => j.status === "queued" || j.status === "uploading");

  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  function remove(key: string) {
    running.current.get(key)?.abort();
    running.current.delete(key);
    setJobs((list) => list.filter((j) => j.key !== key));
  }

  function clear() {
    running.current.forEach((c) => c.abort());
    running.current.clear();
    setJobs([]);
  }

  const done = jobs.filter((j) => j.status === "done").length;
  const failed = jobs.filter((j) => j.status === "error").length;

  return (
    <Context.Provider value={add}>
      {children}
      {jobs.length > 0 && (
        <section
          aria-label="Uploads"
          className="fixed inset-x-3 bottom-24 z-40 rounded-2xl border border-line bg-surface shadow-2xl md:inset-x-auto md:right-5 md:bottom-5 md:w-96"
        >
          <div className="flex items-center gap-1 py-1 pr-1 pl-4">
            <p className="mr-auto font-semibold" role="status">
              {busy ? `Uploading ${done} of ${jobs.length}` : failed ? `${failed} failed, ${done} uploaded` : `${done} uploaded`}
            </p>
            <button className="icon-btn" onClick={() => setOpen(!open)} aria-label={open ? "Hide uploads" : "Show uploads"}>
              {open ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
            </button>
            <button className="icon-btn" onClick={clear} aria-label={busy ? "Cancel all uploads" : "Close uploads"}>
              <X size={20} />
            </button>
          </div>
          {open && (
            <ul className="max-h-[40dvh] overflow-y-auto px-4 pb-3">
              {jobs.map((job) => (
                <li key={job.key} className="py-2">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="mr-auto truncate">{job.file.name}</span>
                    {job.status === "done" && <Check size={18} className="text-accent" aria-label="Uploaded" />}
                    {job.status === "error" && (
                      <button className="icon-btn !size-8" aria-label={`Retry ${job.file.name}`}
                        onClick={() => patch(job.key, { status: "queued", sent: 0, error: undefined })}>
                        <RotateCw size={16} />
                      </button>
                    )}
                    {job.status !== "done" && (
                      <button className="icon-btn !size-8" aria-label={`Cancel ${job.file.name}`} onClick={() => remove(job.key)}>
                        <X size={16} />
                      </button>
                    )}
                  </div>
                  {job.status === "error" ? (
                    <p className="text-sm text-danger">{job.error}</p>
                  ) : (
                    <progress
                      className="block h-1 w-full appearance-none overflow-hidden rounded-full bg-raised [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-raised [&::-webkit-progress-value]:bg-accent"
                      max={job.file.size}
                      value={job.sent}
                      aria-label={`${job.file.name} progress`}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </Context.Provider>
  );
}
