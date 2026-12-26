// Fetches photos and videos straight from Google Drive with the user's token,
// so media never passes through the app's server. Only /_drive/ is handled;
// pages and API calls go to the network untouched and nothing is cached.

const TOKEN_TTL = 5 * 60 * 1000;
let token = null;
let tokenAt = 0;
let pending = null;
let userId = null;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("message", (event) => {
  if (event.data?.type === "claim") event.waitUntil(self.clients.claim());
  if (event.data?.type === "user" && event.data.id !== userId) {
    userId = event.data.id;
    token = null; // never reuse another account's token
    pending = null;
  }
});

function getToken(fresh) {
  if (!fresh && token && Date.now() - tokenAt < TOKEN_TTL) return Promise.resolve(token);
  if (pending) return pending;
  const owner = userId;
  const mine = fetch("/api/drive/token", { credentials: "same-origin", cache: "no-store" })
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error("no token"))))
    .then((data) => {
      // The account changed while waiting, so this token may be someone else's.
      if (owner !== userId) return getToken(true);
      token = data.token;
      tokenAt = Date.now();
      return token;
    })
    .finally(() => {
      if (pending === mine) pending = null;
    });
  pending = mine;
  return mine;
}

async function media(request, url) {
  const id = url.pathname.slice("/_drive/".length);
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return new Response(null, { status: 404 });

  const range = request.headers.get("range");
  const load = async (fresh) => {
    const headers = { Authorization: `Bearer ${await getToken(fresh)}` };
    if (range) headers.Range = range;
    return fetch(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`, {
      headers,
      signal: request.signal,
    });
  };

  let res;
  try {
    res = await load(false);
    if (res.status === 401) res = await load(true);
  } catch {
    return new Response(null, { status: 502 });
  }
  if (!res.ok) return new Response(null, { status: res.status });

  const type = url.searchParams.get("type") ?? "";
  const headers = new Headers({
    "Content-Type": /^(image|video)\//.test(type) ? type : "application/octet-stream",
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    // A file opened directly must never run scripts on this site (SVG).
    "Content-Security-Policy": "default-src 'none'; sandbox",
  });

  // Google does not expose Content-Range to scripts, so rebuild it.
  const size = Number(url.searchParams.get("size"));
  const match = range?.match(/^bytes=(\d*)-(\d*)$/);
  if (res.status === 206 && match && size > 0) {
    let start = Number(match[1]);
    let end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
    if (!match[1]) {
      start = Math.max(size - Number(match[2]), 0);
      end = size - 1;
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    headers.set("Content-Length", String(end - start + 1));
  } else if (size > 0 && res.status === 200) {
    headers.set("Content-Length", String(size));
  }

  const name = url.searchParams.get("download");
  if (name) {
    headers.set("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(name)}`);
  }
  return new Response(res.body, { status: res.status, headers });
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith("/_drive/")) return;
  if (event.request.method === "GET") event.respondWith(media(event.request, url));
});
