import "server-only";
import { DriveAuthError, DriveError } from "./errors";

const API = "https://www.googleapis.com/drive/v3";
const RETRY_REASONS = new Set(["rateLimitExceeded", "userRateLimitExceeded"]);

export async function toDriveError(res: Response) {
  const body = await res.json().catch(() => null);
  const reason: string = body?.error?.errors?.[0]?.reason ?? "unknown";
  if (res.status === 401 || reason === "insufficientPermissions") return new DriveAuthError();
  return new DriveError(res.status, reason, body?.error?.message ?? res.statusText);
}

export function createDriveClient(token: string) {
  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(`${API}${path}`, {
        ...init,
        cache: "no-store",
        headers: {
          Authorization: `Bearer ${token}`,
          ...(init.body ? { "Content-Type": "application/json" } : {}),
          ...init.headers,
        },
      });
      // A delete answers with no body.
      if (res.ok) return (res.status === 204 ? undefined : await res.json()) as T;

      const error = await toDriveError(res);
      const retryable =
        error instanceof DriveError && (error.status === 429 || RETRY_REASONS.has(error.reason));
      if (!retryable || attempt >= 3) throw error;
      await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
    }
  }

  return {
    token,
    list<T>(params: Record<string, string>) {
      return request<{ files: T[]; nextPageToken?: string }>(`/files?${new URLSearchParams(params)}`);
    },
    about<T>(fields: string) {
      return request<T>(`/about?${new URLSearchParams({ fields })}`);
    },
    get<T>(id: string, fields: string) {
      return request<T>(`/files/${id}?${new URLSearchParams({ fields })}`);
    },
    create<T>(metadata: object, fields = "id") {
      return request<T>(`/files?${new URLSearchParams({ fields })}`, {
        method: "POST",
        body: JSON.stringify(metadata),
      });
    },
    update<T>(id: string, metadata: object, params: Record<string, string> = {}) {
      return request<T>(`/files/${id}?${new URLSearchParams({ fields: "id", ...params })}`, {
        method: "PATCH",
        body: JSON.stringify(metadata),
      });
    },
    /** Skips the trash. There is no way back. */
    deleteForever(id: string) {
      return request<void>(`/files/${id}`, { method: "DELETE" });
    },
  };
}

export type DriveClient = ReturnType<typeof createDriveClient>;
