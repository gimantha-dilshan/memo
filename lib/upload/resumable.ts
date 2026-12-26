// Google Drive resumable upload protocol. The transport is passed in so the
// retry and resume logic can be tested without a browser.

/** Must be a multiple of 256 KiB. */
export const CHUNK_SIZE = 8 * 1024 * 1024;
const MAX_FAILURES = 6;

export interface ChunkResponse {
  status: number;
  range: string | null;
  body: string;
}

export type Send = (
  url: string,
  contentRange: string,
  body: Blob | null,
  onProgress?: (loaded: number) => void,
) => Promise<ChunkResponse>;

export class SessionExpiredError extends Error {}

/** "bytes=0-524287" means the next byte to send is 524288. */
export function nextOffset(range: string | null) {
  const match = range?.match(/bytes=0-(\d+)/);
  return match ? Number(match[1]) + 1 : 0;
}

interface Options {
  url: string;
  file: Blob;
  send: Send;
  signal?: AbortSignal;
  onProgress?: (sent: number) => void;
  chunkSize?: number;
  sleep?: (ms: number) => Promise<void>;
}

/** Resolves with the response body of the finished file. */
export async function uploadResumable({
  url,
  file,
  send,
  signal,
  onProgress,
  chunkSize = CHUNK_SIZE,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
}: Options): Promise<string> {
  const size = file.size;
  let offset = 0;
  let failures = 0;
  let askStatus = false;

  while (true) {
    signal?.throwIfAborted();
    let res: ChunkResponse | null = null;
    try {
      if (askStatus || offset >= size) {
        res = await send(url, `bytes */${size}`, null);
      } else {
        const start = offset;
        const end = Math.min(start + chunkSize, size);
        res = await send(url, `bytes ${start}-${end - 1}/${size}`, file.slice(start, end), (loaded) =>
          onProgress?.(start + loaded),
        );
      }
    } catch {
      signal?.throwIfAborted(); // network drop: fall through to retry
    }

    if (res?.status === 200 || res?.status === 201) {
      onProgress?.(size);
      return res.body;
    }
    if (res?.status === 308) {
      const next = nextOffset(res.range);
      if (next > offset) failures = 0;
      else if (!askStatus && ++failures >= MAX_FAILURES) throw new Error("Upload made no progress");
      offset = next;
      askStatus = false;
      onProgress?.(offset);
      continue;
    }
    if (res?.status === 404 || res?.status === 410) throw new SessionExpiredError("Upload expired");
    if (res && res.status < 500 && res.status !== 429) {
      throw new Error(res.status === 403 ? "Google Drive refused the upload. Is your Drive full?" : "Upload failed");
    }

    if (++failures >= MAX_FAILURES) throw new Error("Connection lost. Try again.");
    await sleep(Math.min(1000 * 2 ** (failures - 1), 15_000));
    askStatus = true;
  }
}

export function xhrSend(signal?: AbortSignal): Send {
  return (url, contentRange, body, onProgress) =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const abort = () => xhr.abort();
      xhr.open("PUT", url);
      xhr.setRequestHeader("Content-Range", contentRange);
      if (onProgress) xhr.upload.onprogress = (e) => onProgress(e.loaded);
      xhr.onload = () =>
        resolve({
          status: xhr.status,
          range: xhr.status === 308 ? xhr.getResponseHeader("Range") : null,
          body: xhr.responseText,
        });
      xhr.onerror = xhr.onabort = () => reject(new Error("network"));
      xhr.onloadend = () => signal?.removeEventListener("abort", abort);
      signal?.addEventListener("abort", abort);
      xhr.send(body);
    });
}
