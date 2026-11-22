# DESIGN.md: Bolang Petualang (IPAS Kelas III SD/MI, Visual Ramah Anak)

## Design Read
Reading this as: Illustrated children's adventure web app for Grade 3 SD/MI students (ages 8 to 9), matching the user's Bolang Petualang chibi wooden-board references (carved wood frames with corner rivets, stitched cream parchment cards, round wooden HUD buttons, bright Nusantara sky-and-meadow scenery, glossy green Lanjut buttons, and bite-sized visual slide cards), dial **ENERGY 3 / RHYTHM 3 / MOTION 2**.

## Key Principles (Addressing Grade 3 Feedback)
- **Visual-First, Bite-Sized Copy**: Setiap layar memprioritaskan gambar, ilustrasi kartun berwarna, dan kalimat pendek 1 sampai 2 baris agar sesuai tahap operasional konkret anak kelas 3 SD. Detail kurikulum panjang (11 butir CP dan tabel indikator guru) disembunyikan di balik tombol buka-tutup opsional.
- **Interactive Slide Deck Chapters**: Bab 5 dan Bab 6 disajikan sebagai 5 kartu visual bergantian (`Kartu 1 / 5` dengan tombol `Sebelumnya` dan `Lanjut`) agar siswa tidak melihat dinding teks panjang.
- **Chibi Bolang Buddies (100% Orisinal)**: Menggunakan ilustrasi vektor SVG orisinal yang dibuat khusus untuk proyek ini (`bolang-chibi-boy.svg`, `bolang-chibi-girl.svg`, `peta-nusantara.svg`) beserta 3 ilustrasi orisinal yang di-generate (`bolang-guide.jpg`, `bab5-kenampakan.jpg`, `bab6-masyarakat.jpg`), tanpa memakai atau memotong gambar dari tangkapan layar referensi.

## Color System (R-01, R-25, R-29 — Verified via contrast-check.py)
- **Core 1 (Kayu Petualang / Adventure Wood)**: `#8C4514` (teks putih 7.06:1), papan kayu gelap `#75360C` (teks krem `#FFF8DC` 8.61:1), bingkai garis `#4A2107`.
- **Core 2 (Alam Nusantara & Aksi Lanjut / Meadow Green)**: `#1F7A2E` (teks putih 5.41:1), latar bukit rumput `#6EC63B` ke `#3E9926`.
- **Core 3 (Langit Nusantara & Diskusi / Sky Blue)**: `#1A5FB4` (teks putih 6.29:1), langit cerah `#4FC3F7` ke `#B3E5FC`.
- **Deliberate Accent (Kuning Matahari & Lencana Oranye)**: Kuning `#FFD54F` (tinta kakao `#2B1A0E` 11.84:1) dan oranye bata `#B83B1A` (teks putih 5.71:1) khusus untuk judul papan, nomor TP, dan lencana aktif.
- **Neutrals**: Kertas perkamen jahit `#FFF5D6`, tinta utama kakao gelap `#2B1A0E` (15.34:1), tinta sekunder cokelat hangat `#5C3D24` (8.98:1), garis jahit `#C78D44`.
- **Status Semantik**: Benar `#166534` pada `#DCFCE7` (6.49:1), Salah `#991B1B` pada `#FEE2E2` (6.80:1).

## Typography, Elevation & Motion (R-06, R-10, R-11, R-12, R-19)
- **Judul**: `Fredoka` / `Baloo 2` tebal membulat, akrab bagi anak SD kelas III.
- **Isi**: `Poppins` terbuka dan jelas dengan ukuran cair `clamp()`.
- **Glassmorphism & Glow**: 0 elemen blur dan 0 glow neon dekoratif; seluruh papan kayu dan perkamen jahit memakai permukaan solid berbayangan cetak taktil (`0 4px 0 #4A2107`).
- **Motion (Dial 2)**: Pergantian kartu visual, rotasi kompas, hover tombol taktil, balik flashcard. 0 animasi loop tanpa henti; menghormati `prefers-reduced-motion: reduce`.
