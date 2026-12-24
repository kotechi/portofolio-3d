# Portofolio komik 3D

Portofolio yang bisa dimainkan. Dunianya satu halaman komik raksasa: gutter jadi jalan, tiap panel jadi zona.
Dibuat dengan Three.js, cannon-es, dan Vite.

## Menjalankan

```bash
npm install
npm run dev      # mode pengembangan
npm run build    # hasil jadi di folder dist/
npm run preview  # mencoba hasil build
```

Folder `dist/` adalah situs statis, bisa diunggah ke Vercel, Netlify, GitHub Pages, atau dibuka lewat Laragon di `/portofolio-3d/dist/`.

## Menerbitkan

Setiap push ke branch `main` otomatis di-build dan diterbitkan ke GitHub Pages lewat `.github/workflows/deploy.yml`.
Domain sendiri diatur di Settings > Pages > Custom domain, tanpa perlu file CNAME.

## Mengubah isi

Semua teks, proyek, skill, dan kontak ada di `src/data/content.js`. Dunia 3D dan versi baca memakai data yang sama.

- **Kontak**: tambah atau ubah `value` dan `href`. Yang kosong otomatis disembunyikan.
- **Proyek**: tambah objek baru, mesin arcade ikut bertambah (paling pas 4 sampai 6). `art` memilih ilustrasi dari `src/ui/art.js`.
- **Huruf 3D**: ganti `profile.letters` (A-Z, maksimal 8 huruf).
- Judul dan deskripsi untuk mesin pencari ada di `index.html`.

## Kontrol

| Tombol | Fungsi |
| --- | --- |
| WASD / panah | Jalan |
| Shift | Lari |
| Spasi | Lompat (lompat ganda terbuka setelah semua blok skill dipukul) |
| E / Enter | Periksa objek |
| M | Peta, lompat ke panel lain |
| Geser / scroll | Putar kamera / zoom |

Di ponsel ada joystick dan tombol lompat. Tautan `#baca` langsung membuka versi baca, cocok untuk dibagikan ke perekrut.

## Struktur

- `src/data/content.js`: isi portofolio
- `src/core/`: material tinta dan halftone (`ink.js`), garis tepi (`comic.js`), fisika, input, suara
- `src/world/`: denah panel (`layout.js`), isi tiap zona (`world.js`), karakter (`hero.js`), efek (`fx.js`)
- `src/ui/`: dialog, versi baca, ilustrasi, dan game Snake

Font: Dela Gothic One, Bangers, Comic Neue (SIL Open Font License).
