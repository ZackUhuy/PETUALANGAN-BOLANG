# Petualangan Bolang (Media Pembelajaran IPAS Kelas III SD/MI)

Media pembelajaran web interaktif bertema petualangan Bolang untuk mata pelajaran IPAS Kelas III SD/MI, disusun oleh Kelompok 1 Kelas PGMI 7A, UIN Raden Mas Said Surakarta.

## Isi Media Pembelajaran
1. **Capaian Pembelajaran (CP)**: Acuan resmi IPAS Fase B (Keputusan Kepala BSKAP No. 032/H/KR/2024) untuk elemen Pemahaman IPAS dan 6 tahap Keterampilan Proses.
2. **Tujuan Pembelajaran (TP Tiap Bab)**: Tujuan umum, tujuan buku siswa, rumusan ABCD (level kognitif C1 sampai C3), serta indikator ketercapaian tujuan Bab 5 dan Bab 6.
3. **Materi Bab 5 (Aku dan Lingkungan Sekitarku)**: Denah rumah (dengan simulasi denah interaktif SVG), denah lingkungan dan arah mata angin (dengan simulasi kompas interaktif), kenampakan alam daratan dan perairan, bagian sungai, kenampakan buatan, simbol denah, aktivitas, dan 10 latihan Coba Pahami.
4. **Materi Bab 6 (Aku Bagian dari Masyarakat)**: Lambang daerah, fungsi ibu kota, perbandingan desa dan kelurahan, ketentuan RT/RW, susunan pemerintahan daerah (dengan eksplorasi tingkatan wilayah Provinsi sampai RT), Pilkada dan Pilkades, tugas pemimpin, kartu istilah penting, proyek mini, dan rangkuman bab.
5. **Kuis Digital**: Paket evaluasi pilihan ganda Bab 5 (7 soal), Bab 6 (7 soal), Final Mission gabungan (10 soal), umpan balik pembahasan, lencana hasil, dan 4 soal uraian mandiri.
6. **Ruang Diskusi**: 5 pertanyaan pemantik Bab 5 dan Bab 6, papan tanggapan lokal di browser, filter topik, pencarian, dan salin rekap diskusi.
7. **Games Edukasi**: 4 permainan interaktif (Misi Cari Jalan, Pilah Kenampakan, Susun Wilayah, dan Siapa yang Bertugas) yang mendukung layar sentuh, mouse, dan keyboard.
8. **Profil Kita**: Identitas penyusun Kelompok 1 PGMI 7A.

## Fitur Audio
- **Efek Suara**: Umpan balik klik navigasi, simulasi, jawaban benar/salah, dan selesai misi (Web Audio API).
- **Musik Latar**: Melodi marimba petualangan ringan dengan tombol aktif/mati terpisah.
- **Bacakan**: Narasi suara bahasa Indonesia (Web Speech API) untuk membacakan isi halaman aktif.

## Cara Menjalankan
- **Versi Web**: Buka langsung file `index.html` di browser modern, atau deploy ke Vercel / GitHub Pages dari branch `main` folder root (`/`).
- **Versi APK Android (Offline)**: Dibangun otomatis lewat GitHub Actions (`Capacitor Android`) dari folder `android-app/`. File siap instal tersedia di halaman **Releases** (`Bolang-Petualang-IPAS-Kelas3.apk`).
