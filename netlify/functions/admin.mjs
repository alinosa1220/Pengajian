import { getStore } from "@netlify/blobs";

const HEAD = ["Waktu Input", "Nama", "Kelompok", "Kelas", "Desa", "Jam Hadir", "Kesemangatan"];
const aman = (s) => (/^[=+\-@]/.test(s) ? "'" + s : s);
const csvSel = (s) => `"${aman(String(s)).replace(/"/g, '""')}"`;

export default async (req) => {
  const pass = Netlify.env.get("ADMIN_PASSWORD");
  const kirim = req.headers.get("x-admin-password") || "";
  if (!pass || kirim !== pass)
    return new Response(JSON.stringify({ error: "Password salah." }), { status: 401, headers: { "content-type": "application/json" } });

  const store = getStore({ name: "absensi", consistency: "strong" });
  const { blobs } = await store.list();
  const keys = blobs.map((b) => b.key).sort().reverse(); // terbaru di atas
  const rows = (await Promise.all(keys.map((k) => store.get(k, { type: "json" })))).filter(Boolean);

  if (new URL(req.url).searchParams.get("format") === "csv") {
    const baris = rows.map((r) => [r.waktu, r.nama, r.kelompok, r.kelas, r.desa, r.jam, r.semangat].map(csvSel).join(","));
    const csv = "\uFEFF" + [HEAD.map(csvSel).join(","), ...baris.reverse()].join("\r\n");
    return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8" } });
  }
  return new Response(JSON.stringify({ rows }), { headers: { "content-type": "application/json" } });
};

export const config = { path: "/api/admin" };
