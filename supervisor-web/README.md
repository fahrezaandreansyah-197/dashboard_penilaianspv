# Performa & Iuran Supervisor 2026-2027

Website untuk menampilkan penilaian performa dan iuran supervisor (dari file Excel).
- **Peserta rapat**: buka link, tanpa login, hanya bisa melihat.
- **Admin (3-4 orang)**: login di `/admin` dengan akun masing-masing, bisa edit nilai & iuran, dan melihat **Riwayat Edit** (siapa mengubah apa, kapan, nilai lama → baru).

Teknologi: Next.js (statis) + Supabase (database & login). Semua gratis.

## 1. Siapkan Supabase
1. Daftar di supabase.com → *New project* (free).
2. Buka **SQL Editor**, jalankan isi `supabase/schema.sql`, lalu `supabase/seed.sql` (data dari Excel).
3. **Authentication → Providers → Email**: matikan *Allow new users to sign up* (agar orang lain tidak bisa mendaftar).
4. **Authentication → Users → Add user**: buat satu akun per admin (email + password).
5. Daftarkan mereka sebagai admin (ganti email dan nama), di SQL Editor:
   ```sql
   insert into admins(user_id, name)
   select id, 'Nama Admin 1' from auth.users where email = 'admin1@email.com';
   ```
   Ulangi untuk tiap admin. Nama ini yang tampil di riwayat edit.
6. **Project Settings → API**: salin *Project URL* dan *anon public key*.

## 2. Jalankan lokal
```bash
cp .env.example .env.local   # isi URL dan anon key
npm install
npm run dev
```
Buka http://localhost:3000 (umum) dan http://localhost:3000/admin (admin).

## 3. Publikasikan (gratis)
Push folder ini ke GitHub, lalu import di **Vercel** (atau Cloudflare Pages: build `npm run build`, output `out`).
Isi dua environment variable yang sama dengan `.env.local`.

## Catatan
- Keamanan ada di database (Row Level Security): anon key boleh publik, tapi tanpa login admin tidak ada yang bisa mengubah data.
- Free tier Supabase di-pause jika 1 minggu tanpa aktivitas; buka dashboard Supabase untuk mengaktifkan lagi.
- Bulan penilaian: Agustus 2026–Juli 2027; iuran: Oktober 2026–Juli 2027 (ubah di `src/lib/config.ts`).
- Data awal: nilai Agustus–Oktober dan iuran Oktober–November dari Excel. Kolom "Lunas" di Excel kosong, jadi semua tampil "Belum" sampai admin mengisinya.
