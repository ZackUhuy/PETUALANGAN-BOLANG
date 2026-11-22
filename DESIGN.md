# DESIGN.md: Petualangan Bolang (Referensi Canva Interaktif + IPAS Kelas III)

## Design Read
Reading this as: Interactive cartoon adventure presentation web app (Hub-and-Spoke) for Grade 3 SD/MI students (ages 8 to 9) and PGMI educators, combining the visual structure of `amelitagayuhsilindri.my.canva.site` (hanging wood signs, terracotta overlapping pill buttons, tabbed folders, pastel mint game rooms, dashed ice-blue profile card) with the Bolang Nusantara adventure theme, dial **ENERGY 3 / RHYTHM 3 / MOTION 2**.

## Identity & Architecture
- **Format**: Hub-and-Spoke presentation stage (Cover -> Menu Utama 8 pos -> Sub-halaman tematik dengan tombol kembali papan kayu `<- KEMBALI` dan ikon `Home`), plus laci navigasi cepat di ponsel/desktop agar pengguna dapat berpindah antar pos tanpa tersesat.
- **Identity Motif**: Papan kayu gantung berdaun hijau, pita melengkung oranye-terakota, kartu menu berilustrasi dengan tombol pill menumpuk di tepi bawah, folder bertab (charcoal dan olive), dan karakter Bolang sebagai pemandu.
- **Theme Choice (R-21)**: Fixed bright daylight classroom and outdoor adventure surfaces matching elementary school Canva interactive presentations and the cream-backed storybook illustrations.

## Color System (R-01, R-25, R-29)
Disarikan dari referensi Canva dan ilustrasi Bolang. Semua pasangan diverifikasi lulus WCAG AA dengan `contrast-check.py` (rasio 5.61:1 sampai 15.53:1):

- **Core 1 (Aksi & Pita / Brick Terracotta)**: `#B83B1A` (putih di atasnya 5.71:1; di atas krem 5.61:1), hover `#9E3014` (7.27:1). Dipakai untuk tombol `MULAI`, tombol pill menu, pita judul bab, dan sorotan kalimat inti.
- **Core 2 (Alam & Ruang Game / Leaf Green & Olive)**:
  - Leaf Green `#2D6A3E` (putih di atasnya 6.48:1), ruang game mint `#EBF7D8` (teks hijau 5.81:1).
  - Olive Folder `#50642C` (putih di atasnya 6.56:1) berpasangan dengan Charcoal Folder `#2E2E2E` (13.58:1).
- **Core 3 (Langit & Ruang Diskusi / Sky Royal Blue)**: `#1E5CA8` (putih di atasnya 6.66:1), kartu biru es `#DCF2FC` (teks biru 5.76:1; tinta gelap 13.65:1), langit cover `#CFEFFB`.
- **Deliberate Accent (Papan Kayu & Lencana Amber)**:
  - Kayu `#7A4420` dengan teks krem kayu `#FFF7DB` (7.32:1) untuk papan judul gantung dan tombol `<- KEMBALI`.
  - Amber `#FFA800` dengan tinta gelap `#1E2421` (8.16:1) khusus untuk kartu `Profil Kita` di Cover dan lencana penghargaan.
- **Neutrals**: Kertas materi `#FFFDF7`, dinding kelas hangat `#F8F1E1`, tinta utama `#1E2421` (15.53:1), tinta sekunder `#465362` (7.72:1).
- **Status Semantik**: Benar `#166534` pada `#DCFCE7` (6.49:1), Salah `#991B1B` pada `#FEE2E2` (6.80:1).

## Typography (R-06)
- **Display & Papan Judul**: `Fredoka` dan `Baloo 2` (membulat, tegas, akrab bagi anak SD kelas III).
- **Isi & UI**: `Poppins` (geometris terbuka, mudah dibaca pada kartu kertas materi dan tabel).
- **Skala Cair**: `clamp()` untuk judul dan paragraf agar nyaman di layar 16:9 maupun ponsel 375px.

## Elevation, Radius, Glass & Motion (R-10, R-11, R-12, R-13, R-19)
- **Glassmorphism Dose Cap (R-10)**: Diterapkan tepat pada **1 elemen saja**, yaitu panel bingkai biru langit transparan pada halaman Menu Utama (mengacu pada Slide 2 referensi). Seluruh kartu lain memakai permukaan solid.
- **Radius**: Variasi terukur: `999px` khusus tombol pill merah-terakota pada kartu menu & tombol `MULAI`, `10px` untuk input & tab kontrol, `18px` untuk kartu kertas materi, `26px` untuk panel Menu Utama dan kartu identitas.
- **Shadow**: Bayangan cetak tegas (`0 4px 0`) hanya pada tombol aksi, papan kayu, dan kartu utama agar terasa taktil seperti permainan edukasi. 0 glow dekoratif.
- **Motion (Dial 2)**: Transisi antar slide/tampilan, hover tombol taktil, rotasi jarum kompas, umpan balik kuis/game. 0 animasi loop tanpa henti. Menghormati `prefers-reduced-motion: reduce`.

## Composition Variety Across Views (Dial 3)
1. **Cover (`#cover`)**: Latar outdoor langit biru & bukit hijau, papan kayu gantung di tengah atas, kartu amber `Profil Kita` di kanan atas, Bolang di kiri, tombol `MULAI PETUALANGAN` besar di kanan.
2. **Menu Utama (`#menu`)**: Latar ruang kelas hangat + bendera hias, ikon Home di kiri atas, panel glassmorphic biru langit berisi grid 4x2 kartu berilustrasi dengan tombol pill merah-terakota menumpuk di sisi bawah.
3. **CP (`#cp`) & TP (`#tp`)**: Siluet folder/map bertab warna charcoal (`#2E2E2E`) dan olive (`#50642C`) di atas kartu kertas krem.
4. **Materi Bab 5 & Bab 6 (`#bab5`, `#bab6`)**: Pita melengkung oranye-terakota di atas, 4 tab folder topik, kartu kertas besar berbingkai kuning-okre dengan sorotan kalimat inti, panorama ilustrasi, dan alat eksplorasi interaktif.
5. **Kuis (`#kuis`) & Games (`#games`)**: Ruang hijau mint lembut (`#EBF7D8`) dengan papan kayu gantung `KUIS DIGITAL` / `GAMES EDUKASI`.
6. **Ruang Diskusi (`#diskusi`)**: Dinding kelas krem hangat dengan 2 balok pita biru bertumpuk `RUANG` + `DISKUSI` dan workspace 2 kolom.
7. **Profil Kita (`#profil`)**: Latar outdoor langit biru & rumput hijau, kartu identitas biru es berjahitan garis putus-putus di kiri, bingkai foto di kanan, dan grid 5 slot anggota placeholder jujur.
