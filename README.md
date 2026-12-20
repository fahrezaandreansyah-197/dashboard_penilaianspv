# Performa & Iuran Supervisor Kosbaik 2026-2027

Website untuk menampilkan penilaian performa dan iuran supervisor Kosbaik (menggantikan file Excel).

- **Peserta rapat**: buka link, tanpa login, hanya bisa melihat.
- **Admin (3-4 orang)**: login di `/admin` dengan akun masing-masing, mengedit nilai dan iuran langsung di website, dan melihat **Riwayat edit** (siapa mengubah apa, kapan, nilai lama → baru).

Teknologi: Next.js (statis) + Supabase (database & login) + Vercel. Semua gratis.

## Tampilan

| Penilaian (publik) | Iuran (publik) |
|---|---|
| ![Penilaian](docs/publik-nilai.png) | ![Iuran](docs/publik-iuran.png) |

| Login admin | Mobile |
|---|---|
| ![Login admin](docs/admin-login.png) | <img src="docs/mobile.png" width="260" alt="Tampilan mobile"> |

| Admin: input nilai | Admin: input iuran |
|---|---|
| ![Admin nilai](docs/admin-nilai.png) | ![Admin iuran](docs/admin-iuran.png) |

![Admin: pilihan bulan](docs/admin-bulan.png)

> Tangkapan layar memakai data contoh.

## Fitur

**Publik**
- Penilaian per bulan (dropdown bulan), filter Semua/Putra/Putri, rata-rata, grafik per bulan.
- Podium juara (Juara 1-3 sesuai pilihan admin; jika belum dipilih, otomatis 3 nilai tertinggi).
- Tanda kuning/merah di samping nama (arti tanda diatur admin).
- Iuran per bulan: status Lunas / Kurang / Belum lunas / FREE, total saldo, progres terkumpul.
- Total nilai baru tampil jika kelima poin sudah terisi.

**Admin (`/admin`)**
- **Penilaian**: isi 5 poin, tombol *Bersihkan*, pilih *Tanda* (Juara 1-3, kuning, merah), urut dari nilai tertinggi.
- **Iuran**: status lewat dropdown (otomatis Lunas jika dibayar sesuai iuran), isian berformat Rupiah, tombol *Isi iuran standar*.
- **Supervisor**: tambah, ganti nama, urutan, dinilai/tidak, nonaktifkan, hapus.
- **Poin penilaian**: nama aspek dan indikator.
- **Bulan**: tambah bulan/periode, hapus bulan/periode (data nilai dan iuran tetap aman).
- **Pengaturan**: nama periode, iuran standar, keperluan dana, arti tanda kuning/merah.
- **Riwayat edit**: semua perubahan tercatat; admin bisa menghapus seluruh riwayat (tersisa catatan siapa yang menghapus).
- **Keluar otomatis** setelah 15 menit tanpa aktivitas (ubah `IDLE_MENIT` di `src/app/admin/page.tsx`).

## 1. Siapkan Supabase
1. Daftar di supabase.com → *New project* (free). Centang *Grant API access to new tables automatically*.
2. **SQL Editor**: jalankan isi `supabase/schema.sql`, lalu `supabase/seed.sql` (data dari Excel). Instalasi baru **tidak** perlu file `migration_*`.
3. **Authentication → Providers → Email**: matikan *Allow new users to sign up*.
4. **Authentication → Users → Add user**: buat satu akun per admin (email + password panjang dan unik).
5. Daftarkan sebagai admin (ganti email dan nama):
   ```sql
   insert into admins(user_id, name)
   select id, 'Nama Admin 1' from auth.users where email = 'admin1@email.com';
   ```
6. **Project Settings → API**: salin *Project URL* dan kunci *publishable/anon*. **Jangan pernah memakai kunci `service_role`/secret** di website.

## 2. Jalankan lokal
```bash
cd supervisor-web            # folder aplikasi (berisi package.json)
cp .env.example .env.local   # isi URL dan anon key
npm install
npm run dev
```
Buka http://localhost:3000 (umum) dan http://localhost:3000/admin (admin).

## 3. Publikasikan (gratis)
Push ke GitHub, lalu import di **Vercel** dengan **Root Directory** `supervisor-web`. Alternatif yang boleh dipakai komersial: **Cloudflare Pages** (build command `npm run build`, output directory `out`, root `supervisor-web`). Isi environment variable `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## Update dari versi lama
Jalankan file migrasi di SQL Editor **sebelum** men-deploy kode baru, urut dan masing-masing sekali saja:
`migration_v2.sql` → `migration_v3.sql` (tanda juara/kuning/merah) → `migration_v4.sql` (hapus riwayat).

## Keamanan
- Keamanan ada di database (Row Level Security): semua orang boleh membaca, hanya admin yang bisa menulis. Anon key boleh publik.
- Cek berkala: Supabase → Advisors → Security Advisor (harus 0 error).
- Tes cepat: menulis data tanpa login harus ditolak (`row-level security policy`).

## Supaya Supabase tidak di-pause
Supabase gratis di-pause jika 1 minggu tanpa aktivitas. Workflow `.github/workflows/keepalive.yml` membuka database tiap 3 hari secara otomatis.
Pasang sekali: GitHub → Settings → Secrets and variables → Actions → buat secret `SUPABASE_URL` dan `SUPABASE_ANON_KEY` (kunci publishable/anon, bukan secret/service_role), lalu tes lewat tab Actions → *Keepalive Supabase* → *Run workflow* (harus hijau, `Status: 200`).
GitHub menghentikan jadwal jika repo tidak ada commit selama 60 hari; aktifkan lagi lewat tab Actions bila itu terjadi.
Jika proyek sudah terlanjur di-pause: dashboard Supabase → *Restore project*.

## Catatan
- Vercel paket gratis (Hobby) untuk penggunaan non-komersial. Untuk keperluan komersial, pakai Cloudflare Pages atau Vercel Pro.
- Bulan, poin penilaian, periode, dan iuran standar diatur admin dari website (tidak perlu mengubah kode).
- Data awal: nilai Agustus-Oktober dan iuran Oktober-November dari Excel.

## Struktur
```
(root repo)
├── .github/workflows/keepalive.yml   jadwal keepalive Supabase
├── README.md
├── docs/                             tangkapan layar untuk README
└── supervisor-web/                   aplikasi (Root Directory di Vercel)
    ├── src/app          halaman (publik di /, admin di /admin), gaya, ikon
    ├── src/components   Scores, Dues, Manage, History, Shell, Dashboard, dll.
    ├── src/lib          konfigurasi, tipe, koneksi Supabase
    ├── supabase         schema.sql, seed.sql, migration_v2..v4.sql
    └── public           logo
```
