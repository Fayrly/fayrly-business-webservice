# Fayrly Business

Dashboard kerja untuk penyelenggara event: membuat event dan mengajukannya untuk disetujui admin, memilih artis terdaftar atau menambah artis baru di lineup, mengatur jenis dan kuota tiket, jadwal, harga tiket, ulasan, laporan, dan akun. Admin memakai dashboard yang sama untuk meninjau antrean persetujuan event dan mengelola daftar artis Fayrly. Terpisah dari `fayrly-webservice` (situs pembeli) dan hanya memakai API nyata dari gateway.

## Stack

- Angular 22 standalone (`@if`, `@for`, signals, lazy `loadComponent`)
- Tailwind CSS v4 (`@theme` + `@layer components`), palet mint/crimson/canvas
- Poppins self-hosted (`@fontsource/poppins`), ikon `lucide-angular`
- Reactive Forms, functional route guards, HTTP interceptor untuk token + refresh

## Menjalankan

Backend (gateway `:8080`, auth `:8081`, user `:8082`, event `:8083`, report `:8084`, Postgres host `:5432`), dijalankan dari folder induk yang memuat kedua repo:

```bash
cd fayrly-microservice
docker compose up -d
docker compose ps
```

Frontend:

```bash
cd fayrly-business-webservice
npm install
npm start          # http://localhost:4300, proxy /api -> http://localhost:8080
```

Build produksi:

```bash
npm run build      # output: dist/fayrly-business
```

Hentikan backend:

```bash
cd fayrly-microservice
docker compose down
```

## Rute

| Rute | Isi |
| --- | --- |
| `/masuk` | Login penyelenggara (guest-only) |
| `/lupa-password` | Lupa dan reset kata sandi lewat kode |
| `/ringkasan` | Metrik event, hal yang perlu perhatian, jadwal terdekat, status, ulasan, donasi |
| `/events` | Daftar event milik pengguna, filter status/pencarian, badge persetujuan, aksi ajukan publikasi/batalkan/hapus |
| `/events/baru`, `/events/:id/ubah` | Form 5 langkah: Info dasar, Waktu & lokasi, Tiket, Artis, Tinjau; artis bisa dipilih dari daftar Fayrly atau ditambah baru (nama + URL gambar), lalu simpan draf atau ajukan publikasi ke admin |
| `/events/:id` | Detail event, status dan persetujuan, lineup artis (tambah/ubah/hapus), jenis dan kuota tiket, peserta, ulasan, aksi pengelolaan |
| `/persetujuan` | Antrean persetujuan event (butuh izin `event:approve`): setujui dan terbitkan atau tolak dengan catatan |
| `/artis` | Daftar artis Fayrly untuk admin (butuh izin `artist:write`): tambah, ubah, hapus nama dan URL gambar |
| `/jadwal` | Agenda per bulan (WIB), tab Mendatang / Sudah lewat / Semua |
| `/harga` | Ringkasan harga tiket per event + pintasan ke langkah Tiket |
| `/ulasan` | Ulasan peserta per event dengan pagination |
| `/laporan` | Daftar laporan, filter status/jenis, alur draf → kirim → tinjau |
| `/akun` | Profil, daftar izin, ubah kata sandi, keluar |
| `/tanpa-akses` | Halaman untuk akun tanpa izin penyelenggara |

Semua rute selain auth dijaga `authGuard` + `organizerGuard`; rute tertentu memakai `permissionGuard` (misal `report:read`, `event:read`, `event:approve`, `artist:write`). Form event memakai `unsavedChangesGuard`.

## Alur persetujuan dan kepemilikan

- Peran `organizer` memiliki `event:read`, `event:write`, `event:delete`, `report:read`, `report:write`. Organizer tidak bisa menerbitkan event langsung dan tidak bisa mengelola daftar artis Fayrly.
- Admin dengan izin `artist:write` mengelola daftar artis Fayrly (`/artis`). Organizer hanya bisa membaca daftar itu untuk dipilih di lineup, atau menambah artis khusus event (nama + URL gambar).
- Organizer membuat event sebagai draf, lalu memanggil `POST /api/v1/events/:id/submit`. Status persetujuan menjadi `pending` dan event terkunci dari perubahan.
- Admin dengan izin `event:approve` memakai `POST /api/v1/events/:id/approval` dengan `decision` `approved` atau `rejected`. Persetujuan langsung menerbitkan event; penolakan wajib memakai `notes` dan event tetap draf.
- Hanya pemilik event atau pemegang `event:approve` yang boleh mengubah, menghapus, mengajukan, dan mengelola artis atau tiket. Pengguna lain mendapat 403.
- Kuota tiket bisa ditambah kapan saja selama event belum berakhir, selesai, atau dibatalkan. Kuota tidak boleh di bawah jumlah terjual dan reservasi (409). Event yang sudah berakhir menolak perubahan kuota dan jenis tiket baru (409).

## Endpoint yang dipakai

Auth:
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `POST /api/v1/auth/password`
- `POST /api/v1/auth/password/forgot|verify|reset`

Event:
- `GET /api/v1/events/mine?q&status&page&page_size`
- `GET /api/v1/events/:id`
- `POST /api/v1/events`
- `PATCH /api/v1/events/:id`
- `POST /api/v1/events/:id/status` (`ongoing`, `completed`, `cancelled`; draf tidak bisa langsung ke `published`)
- `DELETE /api/v1/events/:id`
- `POST /api/v1/events/:id/submit` (ajukan persetujuan)
- `GET /api/v1/events/approvals?page&page_size` (antrean admin, butuh `event:approve`)
- `POST /api/v1/events/:id/approval` (`approved`/`rejected` + `notes`)
- `POST /api/v1/uploads` (unggah gambar multipart `file`: JPG/PNG/WebP, maks. 5 MB)
- `GET /api/v1/artists?q` (daftar artis Fayrly)
- `POST /api/v1/artists` (butuh `artist:write`)
- `PATCH /api/v1/artists/:artist_id` (butuh `artist:write`)
- `DELETE /api/v1/artists/:artist_id` (butuh `artist:write`)
- `GET /api/v1/events/:id/artists`
- `POST /api/v1/events/:id/artists` (`artist_id` dari daftar atau `name` + `photo_url`)
- `PATCH /api/v1/events/:id/artists/:artist_id` (`name`, `photo_url`)
- `DELETE /api/v1/events/:id/artists/:artist_id`
- `GET /api/v1/events/:id/ticket-types`
- `POST /api/v1/events/:id/ticket-types`
- `PATCH /api/v1/events/:id/ticket-types/:ticket_type_id` (ubah `capacity`)
- `GET /api/v1/events/:id/reviews?page&page_size`
- `GET /api/v1/events/reviews?mine=true&page&page_size` (ulasan terbaru dari event milik organizer)

Laporan:
- `GET /api/v1/reports?q&status&type&mine&page&page_size`
- `GET /api/v1/reports/:id`
- `POST /api/v1/reports`
- `PATCH /api/v1/reports/:id`
- `POST /api/v1/reports/:id/submit`
- `POST /api/v1/reports/:id/review`
- `DELETE /api/v1/reports/:id`

Format respons: daftar `{ data, pagination }`, tunggal `{ data }` (kecuali `/auth/me` → `{ user }`), error `{ error: { code, message, details?, request_id? } }`. Batas `page_size` = 100.

## Struktur

```
src/app/
  core/
    api/        auth, event, report, review service
    auth/       guard, permission helper, unsaved-changes guard
    models/     tipe API (event, report, review, auth, pagination)
    util/       format id-ID/WIB, error message
  layout/       sidebar + topbar
  features/     overview, events, event-form, event-detail, approvals, artists,
                schedule, pricing, reviews, reports, account, login,
                forgot-password, no-access
  shared/ui/    confirm-dialog, empty-state, error-state, status-badge
```

## Catatan & gap backend

- **Promo/voucher**: belum ada field maupun endpoint. Halaman Harga & Promo menandainya "Segera hadir"; harga tiket diatur di langkah Tiket pada form event.
- **Pesanan dan penjualan**: tidak ada endpoint pesanan/penjualan untuk dashboard, jadi tidak ada angka pendapatan. Jenis tiket tersedia lewat endpoint `ticket-types` (harga, kapasitas, terjual, reservasi, tersedia) dan diatur di detail event. Metrik lain yang tampil hanya yang benar-benar tersedia: jumlah event, status, kapasitas, ulasan/rating, donasi (dari target & terkumpul event amal), dan antrean laporan.
- **Unggah gambar**: poster event, gambar artis lineup, dan gambar artis Fayrly diunggah lewat `POST /api/v1/uploads` (JPG/PNG/WebP, maks. 5 MB). File disimpan di disk VPS pada volume Docker `uploads-data`; belum ada CDN atau pembersihan gambar yang tidak dipakai.
- **Check-in peserta**: belum tersedia. Backend sudah menyimpan satu baris `event_tickets` per peserta (token QR, `checked_in_at`, `checked_in_by`), tetapi endpoint check-in dan app panitia belum dibuat, jadi dashboard belum menampilkan data ini.
- **Unpublish**: event terbit tidak bisa kembali ke draf; hanya pembatalan.
- **Edit setelah terbit**: organizer tetap bisa mengubah detail event yang sudah terbit selama belum selesai/dibatalkan. Event yang menunggu persetujuan terkunci sampai admin meninjau.
- **Persetujuan lokal**: antrean persetujuan memakai endpoint event, bukan layanan notifikasi. Admin perlu membuka `/persetujuan` atau badge lonceng di topbar.
- **Urutan daftar** ditentukan backend; UI tidak mengirim parameter sort.
- **Donasi** bukan data pembayaran; berasal dari `donation_target`/`donation_collected` pada event amal.
- **Hapus laporan** memakai izin `report:write` di UI, sementara seed backend menyediakan `report:delete`.
- **Periode laporan** tidak bisa dikosongkan lewat PATCH.
- **Nama/email profil** tidak bisa diubah sendiri; halaman Akun mengarahkan ke administrator.
- **OAuth** (Google/Apple) belum dikonfigurasi.
- **Tim & Akses** sengaja tidak ada: dashboard ini untuk bisnis/penyelenggara, bukan konsol admin pengguna/peran.
