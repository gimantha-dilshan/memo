import { describe, expect, it, vi } from "vitest";
import { type ChunkResponse, nextOffset, type Send, SessionExpiredError, uploadResumable } from "@/lib/upload/resumable";

const file = new Blob([new Uint8Array(25)]);
const ok: ChunkResponse = { status: 200, range: null, body: "done" };
const partial = (last: number): ChunkResponse => ({ status: 308, range: `bytes=0-${last}`, body: "" });

function script(...steps: (ChunkResponse | "drop")[]) {
  const ranges: string[] = [];
  const send: Send = async (_url, range) => {
    ranges.push(range);
    const step = steps.shift();
    if (!step || step === "drop") throw new Error("network");
    return step;
  };
  return { send, ranges };
}

const run = (send: Send, extra = {}) =>
  uploadResumable({ url: "u", file, send, chunkSize: 10, sleep: async () => {}, ...extra });

describe("nextOffset", () => {
  it("reads the Range header", () => {
    expect(nextOffset("bytes=0-524287")).toBe(524288);
    expect(nextOffset(null)).toBe(0);
  });
});

describe("uploadResumable", () => {
  it("sends chunks in order and returns the file", async () => {
    const { send, ranges } = script(partial(9), partial(19), ok);
    const onProgress = vi.fn();
    await expect(run(send, { onProgress })).resolves.toBe("done");
    expect(ranges).toEqual(["bytes 0-9/25", "bytes 10-19/25", "bytes 20-24/25"]);
    expect(onProgress).toHaveBeenLastCalledWith(25);
  });

  it("asks Google where to resume after a dropped connection", async () => {
    const { send, ranges } = script(partial(9), "drop", partial(14), ok);
    await run(send);
    expect(ranges).toEqual(["bytes 0-9/25", "bytes 10-19/25", "bytes */25", "bytes 15-24/25"]);
  });

  it("gives up after repeated failures", async () => {
    const { send } = script();
    await expect(run(send)).rejects.toThrow("Connection lost");
  });

  it("gives up when no bytes are ever accepted", async () => {
    const send: Send = async () => ({ status: 308, range: null, body: "" });
    await expect(run(send)).rejects.toThrow("no progress");
  });

  it("reports an expired session so the caller can restart", async () => {
    const { send } = script({ status: 404, range: null, body: "" });
    await expect(run(send)).rejects.toBeInstanceOf(SessionExpiredError);
  });

  it("stops when cancelled", async () => {
    const controller = new AbortController();
    controller.abort();
    const { send, ranges } = script(ok);
    await expect(run(send, { signal: controller.signal })).rejects.toThrow();
    expect(ranges).toEqual([]);
  });
});
