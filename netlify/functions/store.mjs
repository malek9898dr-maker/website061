import { getStore } from "@netlify/blobs";

export default async (req) => {
  const db = getStore({ name: "asid", consistency: "strong" });
  const path = new URL(req.url).pathname;
  const noStore = { "Cache-Control": "no-store" };
  if (req.method === "GET" && path === "/api/data")
    return Response.json((await db.get("data", { type: "json" })) || {}, { headers: noStore });
  if (req.method === "GET" && path.startsWith("/img/")) {
    const img = await db.get(path.slice(1), { type: "arrayBuffer" });
    return img ? new Response(img, { headers: { "Content-Type": "image/jpeg" } }) : new Response("", { status: 404 });
  }
  if (req.method === "POST" && path.startsWith("/admin/api/")) {
    const key = process.env.ADMIN_KEY;
    if (!key || req.headers.get("X-Admin-Key") !== key)
      return new Response("افتح اللوحة من الرابط السري", { status: 403 });
    if (path === "/admin/api/data") {
      const d = await req.json();
      if (!Array.isArray(d.products)) return new Response("بيانات غير صحيحة", { status: 400 });
      await db.setJSON("data", d);
      return new Response("ok");
    }
    if (path === "/admin/api/image") {
      const body = await req.arrayBuffer();
      if (body.byteLength > 500000) return new Response("الصورة كبيرة", { status: 413 });
      const id = "img/" + crypto.randomUUID();
      await db.set(id, body);
      return new Response("/" + id);
    }
  }
  return new Response("غير موجود", { status: 404 });
};

export const config = { path: ["/api/data", "/img/*", "/admin/api/*"] };
