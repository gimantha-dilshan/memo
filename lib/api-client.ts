export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("offline", "You appear to be offline.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) {
    throw new ApiError(data?.error ?? "server", data?.message ?? "Please reload the page and try again.");
  }
  return data as T;
}
