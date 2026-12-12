import { getStore } from "@netlify/blobs";

// ====== PENGATURAN PILIHAN (ubah di sini) ======
const KELAS = ["Pra remaja", "Remaja", "Pra-nikah"];
const DESA = ["Takengon", "Bm1", "Bm2"];
const SEMANGAT = { 5: "Sangat semangat", 4: "Semangat", 3: "Cukup semangat", 2: "Kurang semangat", 1: "Lesu" };
const NAMA_ACARA = "Pengajian Muda-Mudi Gayo";

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json" } });
const bersih = (v) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, 100);

export default async (req) => {
  if (req.method === "GET")
    return json({ acara: NAMA_ACARA, kelas: KELAS, desa: DESA, semangat: SEMANGAT });
  if (req.method !== "POST") return json({ error: "Metode tidak didukung" }, 405);

  let b;
  try { b = await req.json(); } catch { return json({ error: "Data tidak valid." }, 400); }
  if (b.website) return json({ ok: true }); // honeypot

  const nama = bersih(b.nama), kelompok = bersih(b.kelompok);
  const kelas = bersih(b.kelas), desa = bersih(b.desa), jam = String(b.jam ?? "");
  const sem = Number(b.semangat);

  if (!nama || !kelompok) return json({ error: "Semua kolom wajib diisi." }, 400);
  if (!KELAS.includes(kelas)) return json({ error: "Pilih kelas yang tersedia." }, 400);
  if (!DESA.includes(desa)) return json({ error: "Pilih desa yang tersedia." }, 400);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(jam)) return json({ error: "Jam hadir tidak valid." }, 400);
  if (!SEMANGAT[sem]) return json({ error: "Pilih tingkat kesemangatan." }, 400);

  const wib = new Date(Date.now() + 7 * 3600 * 1000).toISOString().replace("T", " ").slice(0, 19);
  const key = `${new Date().toISOString()}-${Math.random().toString(36).slice(2, 8)}`;
  const store = getStore({ name: "absensi", consistency: "strong" });
  await store.setJSON(key, { waktu: wib, nama, kelompok, kelas, desa, jam, semangat: SEMANGAT[sem] });
  return json({ ok: true });
};

export const config = { path: "/api/absen" };
