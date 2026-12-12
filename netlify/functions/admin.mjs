import { getStore } from "@netlify/blobs";

const json = (o, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });

export default async (req) => {
  const pass = Netlify.env.get("ADMIN_PASSWORD");
  const kirim = req.headers.get("x-admin-password") || "";
  if (!pass || kirim !== pass) return json({ error: "Password salah." }, 401);

  const store = getStore({ name: "absensi", consistency: "strong" });

  if (req.method === "DELETE") {
    let b;
    try { b = await req.json(); } catch { return json({ error: "Data tidak valid." }, 400); }
    const ids = Array.isArray(b.ids) ? b.ids.filter((x) => typeof x === "string") : [];
    await Promise.all(ids.map((id) => store.delete(id)));
    return json({ ok: true, dihapus: ids.length });
  }

  const { blobs } = await store.list();
  const keys = blobs.map((b) => b.key).sort().reverse(); // terbaru di atas
  const rows = (
    await Promise.all(
      keys.map(async (k) => {
        const v = await store.get(k, { type: "json" });
        return v ? { id: k, ...v } : null;
      })
    )
  ).filter(Boolean);
  return json({ rows });
};

export const config = { path: "/api/admin" };
