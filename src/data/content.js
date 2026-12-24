// ============================================================
//  SEMUA ISI PORTOFOLIO ADA DI FILE INI.
//  Ubah teks di sini, dunia 3D dan versi baca ikut berubah.
// ============================================================

export const profile = {
  name: 'Aditiya Fathurrahman',
  handle: 'kotechi',          // judul komik di sampul
  letters: 'ADITIYA',         // huruf 3D raksasa di panel tengah (A-Z, maks. 8 huruf)
  role: 'Fullstack developer yang juga bikin game',
  city: 'Bogor, Indonesia',
  school: 'SMKN 1 Ciomas',
};

export const origin = {
  title: 'Kisah asal',
  frames: [
    { caption: 'Bogor, kota hujan.', text: 'Hujan turun hampir tiap sore. Cocok untuk satu hal: duduk di depan layar dan membuat sesuatu.' },
    { caption: 'SMKN 1 Ciomas.', text: 'Di sinilah kode pertama berubah jadi aplikasi sungguhan, dari absensi siswa sampai game horor 3D.' },
    { caption: 'Sekarang.', text: 'Siang membangun aplikasi web dengan Laravel dan Next.js. Malam merancang game.' },
  ],
  quote: 'Main serius, menang jujur, dan miliki game-mu sendiri.',
  languages: ['Indonesia', 'Inggris'],
};

export const certificates = [
  { name: 'Belajar Dasar Visualisasi Data', by: 'Dicoding', date: 'Oktober 2023' },
  { name: 'Pengenalan ke Logika Pemrograman', by: 'Dicoding', date: 'September 2023' },
  { name: 'Memulai Dasar Pemrograman', by: 'Dicoding', date: 'September 2023' },
];

// `art` memilih gambar animasi di src/ui/art.js. Tautan kosong ('') tidak ditampilkan.
export const projects = [
  {
    id: 'snake', art: 'snake', title: 'Snake Web3', kind: 'Game blockchain', color: '#11b5ae',
    text: 'Game Snake kompetitif di jaringan Stellar Soroban. Pemain membayar tiket masuk dengan token, mengejar skor tertinggi, lalu tiga besar berbagi hadiah lewat smart contract.',
    points: ['Smart contract untuk kompetisi, skor, dan pembagian hadiah', 'Terhubung ke dompet Freighter', 'Papan peringkat tersimpan di blockchain'],
    stack: ['React', 'TypeScript', 'Rust', 'Soroban', 'HTML Canvas'],
    live: 'https://snake-web3-project.vercel.app', code: 'https://github.com/kotechi/snake-web3-project', playable: true,
  },
  {
    id: 'proximity', art: 'proximity', title: 'Proximity Project', kind: 'Game horor 3D', color: '#4a2a9b',
    text: 'Game horor 3D buatan Unity. Lorong gelap, cahaya terbatas, dan sesuatu yang makin dekat.',
    points: ['Dibuat dengan Unity', 'Sudut pandang dan suasana 3D'],
    stack: ['Unity', 'C#'], live: '', code: '',
  },
  {
    id: 'koskita', art: 'koskita', title: 'KosKita', kind: 'Manajemen kos', color: '#ff4f5e',
    text: 'Sistem pengelolaan kos multi-tenant: kamar, kontrak, tagihan, dan pembayaran, dengan database terpisah untuk tiap pengelola. Dikerjakan bersama tim.',
    points: ['Backend multi-tenant dengan Laravel', 'Tagihan dan kontrak penyewa', 'Frontend Next.js'],
    stack: ['Laravel', 'PHP', 'Next.js', 'React'], live: '', code: '',
  },
  {
    id: 'smknid', art: 'smknid', title: 'Smknid', kind: 'Aplikasi mobile', color: '#ffc62e',
    text: 'Aplikasi absensi siswa. Hadir cukup dengan tanda tangan di layar, lalu lokasinya divalidasi.',
    points: ['Absen dengan tanda tangan digital', 'Validasi lokasi siswa'],
    stack: ['Mobile'], live: '', code: '',
  },
  {
    id: 'quran', art: 'quran', title: "Qur'an Digital", kind: 'Aplikasi mobile', color: '#11b5ae',
    text: "Aplikasi mobile untuk membaca Al-Qur'an kapan saja.",
    points: ["Membaca Al-Qur'an dari ponsel"],
    stack: ['Mobile'], live: '', code: '',
  },
  {
    id: 'literapps', art: 'literapps', title: 'LiterApps', kind: 'Perpustakaan', color: '#ff8a3d',
    text: 'Aplikasi perpustakaan yang mengurus alur lengkap: anggota, peminjaman, pengembalian, denda, dan pembayarannya.',
    points: ['Alur pinjam, kembali, dan denda', 'Log aktivitas pengguna'],
    stack: ['Laravel 12', 'Livewire', 'PHP'], live: '', code: 'https://github.com/kotechi/literapps',
  },
];

// Satu blok melayang per skill. `glyph` maksimal 3 karakter.
export const skills = [
  { glyph: 'U',   name: 'Unity + C#',          group: 'Game',    text: 'Dipakai untuk game horor 3D.' },
  { glyph: '3D',  name: 'Three.js + Canvas',   group: 'Game',    text: 'Dunia komik ini dan game Snake.' },
  { glyph: 'RE',  name: 'React + Next.js',     group: 'Web',     text: 'Antarmuka web modern.' },
  { glyph: 'TS',  name: 'TypeScript',          group: 'Web',     text: 'JavaScript dengan sabuk pengaman.' },
  { glyph: 'LA',  name: 'Laravel + PHP',       group: 'Backend', text: 'API, multi-tenant, dan panel admin.' },
  { glyph: 'PY',  name: 'Python',              group: 'Backend', text: 'Skrip dan pengolahan data.' },
  { glyph: 'RS',  name: 'Rust + Soroban',      group: 'Web3',    text: 'Smart contract di jaringan Stellar.' },
  { glyph: 'FL',  name: 'Flutter + Dart',      group: 'Mobile',  text: 'Aplikasi mobile lintas platform.' },
  { glyph: 'DO',  name: 'Docker + GitHub',     group: 'DevOps',  text: 'Dari laptop sampai server.' },
];

// Isi `href` untuk menampilkan. Yang kosong otomatis disembunyikan.
export const contacts = [
  { label: 'GitHub', value: 'github.com/kotechi', href: 'https://github.com/kotechi' },
  { label: 'Email', value: 'aditiya53op@gmail.com', href: 'mailto:aditiya53op@gmail.com' },
  { label: 'LinkedIn', value: 'linkedin.com/in/aditiya-faturrahman-005136387', href: 'https://www.linkedin.com/in/aditiya-faturrahman-005136387/' },
];
