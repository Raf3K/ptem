# Panduan Gambar BLACK LOVE

Semua gambar bawaan adalah **ilustrasi placeholder** (bukan foto asli). Foto produk aslimu sebaiknya diunggah lewat dashboard admin, bukan ditaruh manual di folder.

## 1. Di mana file gambar berada

```
blacklove/
├── public/
│   ├── logo-black.svg            Logo untuk tema terang (navbar, admin)
│   ├── logo-white.svg            Logo untuk tema gelap
│   └── images/
│       ├── products/             240 gambar produk contoh  (bl-001-hitam-1.svg, ...)
│       ├── categories/           7 gambar kategori         (sneakers.svg, ...)
│       ├── brands/               8 logo brand              (velocity.svg, ...)
│       ├── banners/              3 banner hero homepage    (banner-1.svg, ...)
│       └── ui/                   empty-box.svg, avatar-placeholder.svg
├── src/app/
│   ├── icon.svg                  Favicon tab browser
│   ├── apple-icon.png            Ikon iPhone/iPad (180x180)
│   └── opengraph-image.png       Gambar preview saat link dibagikan (1200x630)
└── scripts/generate-images.py    Pembuat ulang semua gambar di atas
```
Isi folder `public/` otomatis tersedia di website, misalnya `public/logo-black.svg` menjadi `/logo-black.svg`.

## 2. Cara mengganti dengan foto asli (disarankan)

Masuk sebagai admin, lalu:

| Yang diganti | Menu admin | Catatan |
|---|---|---|
| Foto produk | **Produk > Edit > Gambar per warna** | Pilih warna, unggah beberapa foto sekaligus. Foto pertama jadi foto utama. Hapus foto placeholder lama dengan tombol Hapus. |
| Gambar kategori | **Kategori** | Hapus lalu buat ulang kategori dengan gambar baru. |
| Logo brand | **Brand** | Sama seperti kategori. |
| Banner homepage | **Banner** | Tambah banner baru, lalu nonaktifkan atau hapus banner lama. Banner aktif dengan urutan terkecil tampil di hero. |
| Logo toko | Ganti file `public/logo-black.svg` dan `public/logo-white.svg` | Pertahankan nama file. Rasio sekitar 6:1. |
| Favicon dan OG | Ganti `src/app/icon.svg`, `apple-icon.png`, `opengraph-image.png` | Pertahankan nama file. |

Foto yang diunggah lewat admin disimpan di Supabase Storage (bucket `product-images`), bukan di folder proyek.

## 3. Ukuran dan format yang disarankan

| Jenis | Ukuran | Format |
|---|---|---|
| Foto produk | 800 x 800 px (persegi) | JPG, PNG, WEBP, maks. 5 MB |
| Kategori | 600 x 600 px | JPG, PNG, WEBP, maks. 5 MB |
| Logo brand | 300 x 120 px | JPG, PNG, WEBP, maks. 5 MB |
| Banner hero | 1600 x 700 px (buat bagian kiri/tengah tidak terlalu ramai karena tertutup teks) | JPG, PNG, WEBP, maks. 5 MB |
| Foto profil | 400 x 400 px | JPG, PNG, WEBP, maks. 2 MB |
| Foto ulasan | bebas | JPG, PNG, WEBP, maks. 3 MB |

## 4. Mengganti gambar placeholder lewat folder (alternatif)

Kamu bisa menimpa file di `public/images/...` dengan **nama dan ekstensi yang sama** (`.svg`). Jika ingin memakai JPG/PNG, ekstensi di database harus ikut diubah, jadi untuk foto asli pakai cara admin di atas.

## 5. Database yang sudah ada

Seed terbaru sudah memakai gambar lokal. Jika database dibuat dari versi lama (yang memakai placehold.co), jalankan `supabase/migrations/005_local_images.sql` di SQL Editor. Migrasi ini hanya mengganti URL placehold.co, gambar yang kamu unggah sendiri tidak disentuh.

## 6. Membuat ulang gambar placeholder

```
pip install cairosvg          # hanya untuk PNG ikon/OG
python3 scripts/generate-images.py
```
