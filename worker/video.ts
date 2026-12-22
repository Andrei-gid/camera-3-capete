// Static assets are always sent whole (200), but seeking — and Safari on iPhone — needs byte ranges (206).
// Used only for the paths listed under run_worker_first in wrangler.jsonc.
type Assets = { fetch: (request: Request) => Promise<Response> };

export const handleVideo = async (request: Request, assets: Assets): Promise<Response> => {
  const clean = new Headers(request.headers);
  clean.delete("range");
  clean.delete("if-range");
  const res = await assets.fetch(new Request(request.url, { method: request.method, headers: clean }));
  if (!res.ok || !(res.headers.get("content-type") || "").startsWith("video/")) return res;

  const headers = new Headers(res.headers);
  headers.set("accept-ranges", "bytes");
  headers.set("cache-control", "public, max-age=86400");

  const m = /^bytes=(\d*)-(\d*)$/.exec((request.headers.get("range") || "").trim());
  if (request.method !== "GET" || !m || (!m[1] && !m[2])) return new Response(res.body, { status: res.status, headers });

  const data = await res.arrayBuffer();
  const size = data.byteLength;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start >= size || start > end) {
    return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
  }
  headers.set("content-range", `bytes ${start}-${end}/${size}`);
  headers.set("content-length", String(end - start + 1));
  return new Response(data.slice(start, end + 1), { status: 206, headers });
};
