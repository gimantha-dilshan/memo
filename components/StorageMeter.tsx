"use client";

import { Info, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import { api } from "@/lib/api-client";
import { formatBytes } from "@/lib/format";
import type { StorageInfo } from "@/lib/types";

const LOW = 0.9;

/** How full the user's Google storage is. */
export default function StorageMeter() {
  const [storage, setStorage] = useState<StorageInfo | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setStorage(await api<StorageInfo>("/api/storage"));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void (async () => load())();
  }, [load]);

  if (error) {
    return (
      <div role="alert">
        <p>{error}</p>
        <button className="btn btn-quiet mt-3" onClick={load}>Try again</button>
      </div>
    );
  }
  if (!storage) {
    return <div role="status" aria-label="Loading storage" className="h-[104px] max-w-md animate-pulse rounded-2xl bg-raised motion-reduce:animate-none" />;
  }
  return <StorageMeterView {...storage} />;
}

export function StorageMeterView({ used, limit, inTrash }: StorageInfo) {
  const [explained, setExplained] = useState(false);
  const noteId = useId();
  const free = limit === null ? null : Math.max(0, limit - used);
  const share = limit ? Math.min(1, used / limit) : 0;
  const low = limit !== null && share >= LOW;
  const usedText = limit === null ? `${formatBytes(used)} used` : `${formatBytes(used)} of ${formatBytes(limit)} used`;

  return (
    <div className="max-w-md">
      <div className="flex items-center gap-1">
        <p className="text-3xl font-semibold tracking-tight">
          {free === null ? usedText : free === 0 ? "No space left" : `${formatBytes(free)} free`}
        </p>
        <button
          className="icon-btn text-muted hover:text-ink aria-expanded:text-accent"
          aria-label="What these numbers cover"
          title="What these numbers cover"
          aria-expanded={explained}
          aria-controls={noteId}
          onClick={() => setExplained(!explained)}
        >
          <Info size={19} />
        </button>
      </div>
      <p id={noteId} hidden={!explained} className="mt-1 mb-4 rounded-2xl bg-raised px-4 py-3 text-[15px]">
        This is your whole Google account. Drive, Gmail and Google Photos share the same space. It does not show how much your Memo files use on their own.
      </p>
      {limit === null ? (
        <p className="mt-1 text-muted">Google did not give a storage limit for this account.</p>
      ) : (
        <>
          <div
            role="meter"
            aria-label="Google storage used"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(share * 100)}
            aria-valuetext={usedText}
            className="mt-2 h-2.5 overflow-hidden rounded-full bg-line"
          >
            <div className={`h-full rounded-full ${low ? "bg-danger" : "bg-accent"}`} style={{ width: `${share * 100}%` }} />
          </div>
          <p className="mt-2 text-muted">{usedText}</p>
        </>
      )}
      {low && (
        <p className="mt-2 flex items-start gap-2">
          <TriangleAlert aria-hidden size={18} className="mt-1 shrink-0 text-danger" />
          {free === 0 ? "New uploads will fail until you free up space." : "Almost full. Uploads stop when there is no space left."}
        </p>
      )}
      {inTrash > 0 && (
        <p className="mt-2 text-muted">
          {formatBytes(inTrash)} of this is in your Google Drive trash. Deleting it forever frees the space.
        </p>
      )}
    </div>
  );
}
