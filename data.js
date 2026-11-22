// Data pembelajaran IPAS Kelas III (Bab 5 & Bab 6), kuis, permainan, diskusi, dan profil Kelompok 1 PGMI 7A.
window.BOLANG_DATA = {
  stations: [
    {
      id: "cp",
      num: "01",
      title: "Capaian Pembelajaran (CP)",
      desc: "Acuan resmi IPAS Fase B (Pemahaman IPAS dan Keterampilan Proses) untuk Kelas III dan IV SD/MI."
    },
    {
      id: "tp",
      num: "02",
      title: "Tujuan Pembelajaran (TP)",
      desc: "Tujuan pembelajaran Bab 5 dan Bab 6 lengkap dengan level kognitif C1 sampai C3 serta indikator penilaian."
    },
    {
      id: "bab5",
      num: "03",
      title: "Materi Bab 5",
      desc: "Aku dan Lingkungan Sekitarku: denah rumah, arah mata angin, rute, kenampakan alam, buatan, dan simbol."
    },
    {
      id: "bab6",
      num: "04",
      title: "Materi Bab 6",
      desc: "Aku Bagian dari Masyarakat: lambang daerah, tingkatan wilayah, desa dan kelurahan, serta tugas pemimpin."
    },
    {
      id: "kuis",
      num: "05",
      title: "Kuis Evaluasi",
      desc: "Soal pilihan ganda Bab 5, Bab 6, Final Mission gabungan, dan latihan uraian refleksi."
    },
    {
      id: "diskusi",
      num: "06",
      title: "Ruang Diskusi",
      desc: "Papan tanggapan siswa berdasarkan pertanyaan pemantik dari materi lingkungan dan masyarakat."
    },
    {
      id: "games",
      num: "07",
      title: "Games Petualangan",
      desc: "4 permainan interaktif: Misi Cari Jalan, Pilah Kenampakan, Susun Wilayah, dan Siapa yang Bertugas."
    },
    {
      id: "profil",
      num: "08",
      title: "Profil Kita",
      desc: "Identitas pengembang media pembelajaran dari Kelompok 1, Kelas PGMI 7A."
    }
  ],

  cp: {
    referensi: "Keputusan Kepala BSKAP Nomor 032/H/KR/2024 tentang Capaian Pembelajaran Kurikulum Merdeka untuk Mata Pelajaran IPAS Fase B (Umumnya Kelas III dan IV SD/MI).",
    ringkasan: "Pada akhir Fase B, peserta didik memahami berbagai konsep sains dan sosial serta menggunakannya untuk menyelesaikan tantangan sehari-hari di lingkungan sekitar.",
    pemahaman: [
      { text: "Bentuk dan fungsi pancaindra.", focus: null },
      { text: "Siklus hidup makhluk hidup dan upaya pelestariannya.", focus: null },
      { text: "Masalah yang berkaitan dengan pelestarian sumber daya alam sebagai upaya mitigasi perubahan iklim.", focus: null },
      { text: "Proses perubahan wujud zat dan perubahan bentuk energi.", focus: null },
      { text: "Sumber dan bentuk energi serta proses perubahan bentuk energi dalam kehidupan sehari-hari.", focus: null },
      { text: "Gejala kemagnetan dalam kehidupan sehari-hari, jenis gaya, dan pengaruhnya terhadap arah, gerak, serta bentuk benda.", focus: null },
      { text: "Peran, tugas, tanggung jawab, serta interaksi sosial yang terjadi di sekitar tempat tinggal dan sekolah.", focus: "bab6" },
      { text: "Pengenalan letak kota/kabupaten dan provinsi tempat tinggalnya melalui peta konvensional/digital.", focus: "bab5" },
      { text: "Ragam bentang alam serta keterkaitannya dengan profesi masyarakat.", focus: "bab5" },
      { text: "Keanekaragaman hayati, keragaman budaya, kearifan lokal, sejarah keluarga dan masyarakat tempat tinggalnya, serta upaya pelestariannya.", focus: "bab6" },
      { text: "Perbedaan kebutuhan dan keinginan, serta nilai mata uang dan fungsinya.", focus: null }
    ],
    keterampilan: [
      {
        title: "Mengamati",
        desc: "Peserta didik mengamati fenomena dan peristiwa secara sederhana menggunakan pancaindra, lalu mencatat hasil pengamatannya."
      },
      {
        title: "Mempertanyakan dan Memprediksi",
        desc: "Secara mandiri, peserta didik mengajukan pertanyaan tentang hal yang ingin diketahui saat pengamatan dan membuat prediksi dari pengetahuan sebelumnya."
      },
      {
        title: "Merencanakan dan Melakukan Penyelidikan",
        desc: "Peserta didik menyusun rencana dan langkah operasional untuk menjawab pertanyaan, lalu melakukan penyelidikan sederhana dengan alat dan bahan yang sesuai."
      },
      {
        title: "Memproses, Menganalisis Data, dan Informasi",
        desc: "Peserta didik mengolah data hasil pengamatan ke dalam tabel, grafik, atau bagan sederhana, lalu membandingkannya dengan prediksi."
      },
      {
        title: "Mengevaluasi dan Refleksi",
        desc: "Peserta didik mengevaluasi penyelidikan melalui refleksi terhadap proses, kendala, atau hasil temuan yang telah dilakukan."
      },
      {
        title: "Mengomunikasikan Hasil",
        desc: "Peserta didik menyampaikan hasil penyelidikan secara lisan maupun tertulis melalui gambar, denah, laporan sederhana, atau presentasi."
      }
    ]
  },

  tp: {
    umum: [
      "Memahami konsep arah, denah, dan peta sederhana serta menggunakannya untuk menentukan lokasi di lingkungan sekitar.",
      "Mengenal struktur pemerintahan daerah (desa/kelurahan, kecamatan, kabupaten/kota) beserta perannya dalam kehidupan masyarakat."
    ],
    bab5: {
      judul: "Bab 5: Aku dan Lingkungan Sekitarku (Denah dan Peta)",
      tpBuku: [
        "Membuat dan menggunakan denah sebagai penunjuk arah.",
        "Membuat denah daerah sekitar tempat tinggal.",
        "Memahami peran penting denah dalam kehidupan."
      ],
      tpKhusus: [
        {
          no: "5.1",
          rumusan: "Setelah mengamati gambar dan permainan arah, peserta didik dapat menyebutkan arah mata angin (utara, selatan, timur, barat) dengan benar.",
          level: "C1 (Mengingat)"
        },
        {
          no: "5.2",
          rumusan: "Setelah mengamati denah kelas/sekolah, peserta didik dapat menunjukkan posisi suatu benda atau ruangan dengan tepat.",
          level: "C2 (Memahami)"
        },
        {
          no: "5.3",
          rumusan: "Setelah berdiskusi dalam kelompok, peserta didik dapat menjelaskan fungsi denah dan peta dengan bahasa sendiri.",
          level: "C2 (Memahami)"
        },
        {
          no: "5.4",
          rumusan: "Setelah mempelajari contoh, peserta didik dapat mengenali simbol dan informasi sederhana pada peta (judul, arah, legenda) dengan benar.",
          level: "C1-C2"
        },
        {
          no: "5.5",
          rumusan: "Setelah berlatih, peserta didik dapat membuat denah sederhana ruang kelas atau rumahnya dengan menggunakan simbol dan arah yang sesuai.",
          level: "C3 (Menerapkan)"
        }
      ],
      indikator: [
        {
          kode: "5.1 - 5.2",
          indikator: "Peserta didik menjawab benar minimal 3 dari 4 pertanyaan arah dan lokasi pada denah.",
          penilaian: "Kuis interaktif / tes lisan"
        },
        {
          kode: "5.3 - 5.4",
          indikator: "Peserta didik mampu menunjukkan dan menyebutkan fungsi serta unsur-unsur peta sederhana.",
          penilaian: "Observasi diskusi, kartu simbol"
        },
        {
          kode: "5.5",
          indikator: "Denah buatan peserta didik memuat arah, simbol, dan letak benda yang sesuai.",
          penilaian: "Penilaian produk (rubrik)"
        }
      ]
    },
    bab6: {
      judul: "Bab 6: Aku Bagian dari Masyarakat (Pemerintahan Daerah)",
      tpBuku: [
        "Mengenal tata kelola kota atau kabupaten tempat tinggal.",
        "Mengenal pemimpin di masyarakat.",
        "Menjelaskan tugas pemimpin di masyarakat."
      ],
      tpKhusus: [
        {
          no: "6.1",
          rumusan: "Setelah mengamati gambar dan ilustrasi, peserta didik dapat menyebutkan tingkatan pemerintahan daerah dari desa/kelurahan, kecamatan, hingga kabupaten/kota dengan urut.",
          level: "C1 (Mengingat)"
        },
        {
          no: "6.2",
          rumusan: "Setelah berdiskusi, peserta didik dapat menjelaskan peran kepala desa/lurah, camat, dan bupati/wali kota secara sederhana.",
          level: "C2 (Memahami)"
        },
        {
          no: "6.3",
          rumusan: "Setelah mengamati contoh nyata di lingkungan sekitar, peserta didik dapat menghubungkan layanan pemerintahan daerah (misalnya kantor desa, puskesmas, jalan, dan sekolah) dengan kebutuhan masyarakat.",
          level: "C2-C3"
        },
        {
          no: "6.4",
          rumusan: "Setelah bermain peran atau permainan kartu, peserta didik dapat menentukan pejabat atau kantor yang tepat untuk suatu kebutuhan masyarakat.",
          level: "C3 (Menerapkan)"
        }
      ],
      indikator: [
        {
          kode: "6.1 - 6.2",
          indikator: "Peserta didik mampu menyusun urutan tingkatan pemerintahan dan menjelaskan tugas masing-masing.",
          penilaian: "Permainan susun urutan / tes lisan"
        },
        {
          kode: "6.3 - 6.4",
          indikator: "Peserta didik mampu mencocokkan kebutuhan masyarakat dengan lembaga atau pejabat yang tepat.",
          penilaian: "Permainan menjodohkan, bermain peran"
        }
      ]
    }
  },

  bab5: {
    rooms: [
      {
        id: "teras",
        nama: "Teras & Halaman",
        posisi: "Bagian paling depan rumah (sisi Selatan pada denah)",
        isi: "Kursi teras, pot tanaman, dan jalan masuk menuju pintu depan.",
        fungsi: "Area menyambut tamu dan tempat bersantai di luar ruangan."
      },
      {
        id: "tamu",
        nama: "Ruang Tamu",
        posisi: "Di depan ruang keluarga, langsung terhubung dengan teras",
        isi: "Meja tamu, kursi sofa, rak buku kecil, dan jendela depan.",
        fungsi: "Tempat menerima tamu yang berkunjung ke rumah."
      },
      {
        id: "keluarga",
        nama: "Ruang Keluarga",
        posisi: "Di tengah rumah, menghubungkan ruang tamu, kamar, dan dapur",
        isi: "Karpet duduk, meja rendah, televisi, dan lemari penyimpanan.",
        fungsi: "Tempat berkumpul, berbincang, dan belajar bersama keluarga."
      },
      {
        id: "kamar1",
        nama: "Kamar Tidur Utama",
        posisi: "Di sisi Barat rumah (sebelah kiri ruang tamu)",
        isi: "Tempat tidur, lemari pakaian, dan meja kecil.",
        fungsi: "Ruang istirahat orang tua."
      },
      {
        id: "kamar2",
        nama: "Kamar Tidur Anak",
        posisi: "Di sisi Barat bagian belakang (utara Kamar Utama)",
        isi: "Tempat tidur anak, meja belajar, kursi, dan rak buku sekolah.",
        fungsi: "Ruang istirahat dan tempat mengerjakan tugas sekolah."
      },
      {
        id: "dapur",
        nama: "Dapur & Ruang Makan",
        posisi: "Di sisi Utara bagian tengah-timur rumah",
        isi: "Kompor, meja makan, rak piring, dan tempat cuci peralatan.",
        fungsi: "Tempat memasak dan makan bersama keluarga."
      },
      {
        id: "mandi",
        nama: "Kamar Mandi",
        posisi: "Di sudut Timur Laut, dekat dapur",
        isi: "Bak mandi atau pancuran, kloset, dan rak sabun.",
        fungsi: "Ruang untuk mandi dan menjaga kebersihan diri."
      },
      {
        id: "garasi",
        nama: "Garasi",
        posisi: "Di sisi Timur rumah (sebelah kanan ruang tamu)",
        isi: "Sepeda, sepeda motor atau mobil, dan rak perkakas.",
        fungsi: "Tempat menyimpan kendaraan keluarga agar aman."
      }
    ],
    compassDirections: [
      {
        code: "U",
        name: "Utara",
        angle: 0,
        right: "Timur (arah matahari terbit)",
        left: "Barat (arah matahari terbenam)",
        back: "Selatan",
        tip: "Saat kamu berdiri menghadap Utara, tangan kananmu menunjuk Timur dan tangan kirimu menunjuk Barat."
      },
      {
        code: "T",
        name: "Timur",
        angle: 90,
        right: "Selatan",
        left: "Utara",
        back: "Barat",
        tip: "Matahari terbit dari arah Timur setiap pagi. Saat menghadap matahari pagi, punggungmu menghadap Barat."
      },
      {
        code: "S",
        name: "Selatan",
        angle: 180,
        right: "Barat",
        left: "Timur",
        back: "Utara",
        tip: "Selatan berada tepat di belakangmu saat menghadap Utara. Pada denah, Selatan biasanya berada di sisi bawah."
      },
      {
        code: "B",
        name: "Barat",
        angle: 270,
        right: "Utara",
        left: "Selatan",
        back: "Timur",
        tip: "Matahari terbenam di arah Barat pada sore hari. Saat menghadap Barat, sebelah kananmu adalah Utara."
      }
    ],
    daratan: [
      { nama: "Gunung", arti: "Bagian daratan yang menjulang tinggi dibandingkan daerah di sekitarnya." },
      { nama: "Bukit", arti: "Daratan yang lebih tinggi daripada wilayah sekitarnya, tetapi umumnya lebih rendah daripada gunung." },
      { nama: "Lembah", arti: "Daerah rendah yang berada di antara bukit atau gunung." },
      { nama: "Dataran rendah", arti: "Wilayah daratan yang relatif rendah dan permukaannya cenderung landai." },
      { nama: "Tanjung", arti: "Daratan yang menjorok ke arah laut." },
      { nama: "Pantai", arti: "Wilayah pertemuan antara daratan dan laut." }
    ],
    perairan: [
      { nama: "Sungai", arti: "Aliran air yang mengalir melalui suatu jalur dari tempat tinggi ke rendah." },
      { nama: "Danau", arti: "Genangan air yang luas dan dikelilingi oleh daratan." },
      { nama: "Rawa", arti: "Daerah yang tergenang air dan biasanya memiliki tumbuhan yang hidup di lingkungan basah." },
      { nama: "Laut", arti: "Perairan luas yang mengandung air asin." },
      { nama: "Teluk", arti: "Bagian laut yang menjorok ke arah daratan." },
      { nama: "Selat", arti: "Perairan yang berada di antara dua pulau atau daratan." }
    ],
    bagianSungai: [
      { nama: "Hulu", arti: "Bagian awal sungai yang umumnya berada di daerah lebih tinggi seperti pegunungan." },
      { nama: "Hilir", arti: "Bagian sungai yang mengarah ke daerah lebih rendah." },
      { nama: "Muara", arti: "Bagian sungai yang menjadi tempat sungai berakhir atau bertemu dengan perairan lain, seperti laut." }
    ],
    buatan: [
      { nama: "Rumah dan gedung", arti: "Bangunan tempat tinggal warga serta pusat kegiatan perkantoran atau layanan." },
      { nama: "Sekolah", arti: "Bangunan yang dibangun untuk kegiatan belajar peserta didik dan guru." },
      { nama: "Jembatan", arti: "Bangunan penghubung dua wilayah yang terpisah oleh sungai, lembah, atau jalan." },
      { nama: "Waduk dan bendungan", arti: "Kolam penampungan air buatan untuk pengairan sawah, pasokan air, dan pembangkit listrik." },
      { nama: "Taman", arti: "Ruang terbuka hijau yang ditata manusia untuk tempat bermain dan bersantai." },
      { nama: "Jalan raya dan jalan tol", arti: "Jalur transportasi darat buatan untuk menghubungkan antarwilayah." },
      { nama: "Jalan layang", arti: "Jalan yang dibangun melayang di atas permukaan tanah untuk mengurai kemacetan." },
      { nama: "Terowongan", arti: "Jalur buatan yang menembus bukit, gunung, atau bawah tanah." }
    ],
    cobaPahami: [
      {
        q: "1. Apa yang dimaksud dengan denah?",
        a: "Denah adalah gambar yang menunjukkan letak suatu tempat atau susunan suatu bangunan dalam ukuran yang jauh lebih kecil daripada keadaan sebenarnya."
      },
      {
        q: "2. Sebutkan manfaat denah dalam kehidupan sehari-hari.",
        a: "Menunjukkan letak suatu tempat atau ruangan, membantu menemukan lokasi yang dituju, menunjukkan susunan ruangan dan benda di dalam bangunan, serta membantu menentukan arah perjalanan."
      },
      {
        q: "3. Apa saja komponen yang perlu ada pada denah?",
        a: "Judul denah, nama tempat atau ruangan, gambaran lokasi atau susunan bangunan, dan penunjuk arah mata angin."
      },
      {
        q: "4. Matahari terbit dari arah mana dan terbenam dari arah mana?",
        a: "Matahari terbit dari arah timur dan terbenam di arah barat."
      },
      {
        q: "5. Jika menghadap utara, di sebelah manakah arah timur?",
        a: "Jika kita menghadap utara, arah timur berada di sebelah kanan, barat di sebelah kiri, dan selatan di belakang kita."
      },
      {
        q: "6. Apa perbedaan kenampakan alam dan kenampakan buatan?",
        a: "Kenampakan alam terbentuk melalui proses alami (bukan buatan manusia), sedangkan kenampakan buatan dibuat atau dibangun oleh manusia untuk memenuhi kebutuhan."
      },
      {
        q: "7. Sebutkan tiga kenampakan daratan dan tiga kenampakan perairan.",
        a: "Contoh daratan: gunung, bukit, lembah (bisa juga dataran rendah, tanjung, pantai). Contoh perairan: sungai, danau, laut (bisa juga rawa, teluk, selat)."
      },
      {
        q: "8. Apa yang dimaksud dengan hulu, hilir, dan muara?",
        a: "Hulu adalah bagian awal sungai di tempat lebih tinggi, hilir adalah bagian sungai menuju tempat lebih rendah, dan muara adalah tempat sungai berakhir atau bertemu laut."
      },
      {
        q: "9. Mengapa simbol diperlukan pada denah?",
        a: "Simbol mewakili tempat, benda, atau kenampakan alam dan buatan sehingga denah menjadi ringkas, rapi, dan lebih mudah dibaca."
      },
      {
        q: "10. Bagaimana denah dapat membantu seseorang menemukan tempat tujuan?",
        a: "Dengan melihat lokasi awal, tempat tujuan, jalan yang tersedia, nama tempat, simbol, dan arah mata angin, seseorang dapat menentukan rute perjalanan yang tepat dan tidak mudah tersesat."
      }
    ]
  },

  bab6: {
    wilayah: [
      {
        level: 1,
        nama: "Provinsi",
        pemimpin: "Gubernur",
        cara: "Dipilih oleh rakyat provinsi melalui Pilkada",
        peran: "Tingkatan wilayah paling besar di atas kota dan kabupaten. Beberapa kota dan kabupaten bergabung dalam satu provinsi.",
        contoh: "Contoh: Provinsi Jawa Barat, Jawa Tengah, Jawa Timur, atau provinsimu sendiri."
      },
      {
        level: 2,
        nama: "Kota atau Kabupaten",
        pemimpin: "Wali Kota (Kota) / Bupati (Kabupaten)",
        cara: "Dipilih oleh rakyat daerah melalui Pilkada",
        peran: "Melindungi masyarakat, meningkatkan mutu kehidupan masyarakat, serta menyelenggarakan pelayanan pendidikan dan kesehatan.",
        contoh: "Memiliki ibu kota sebagai pusat pemerintahan, pendidikan, informasi, dan kegiatan ekonomi."
      },
      {
        level: 3,
        nama: "Kecamatan",
        pemimpin: "Camat",
        cara: "Ditunjuk oleh Wali Kota atau Bupati",
        peran: "Mengoordinasikan kegiatan pemberdayaan masyarakat dan pelayanan dari beberapa desa atau kelurahan.",
        contoh: "Dalam satu kota atau kabupaten terdapat beberapa kecamatan agar pelayanan warga lebih mudah."
      },
      {
        level: 4,
        nama: "Kelurahan atau Desa",
        pemimpin: "Lurah (Kelurahan) / Kepala Desa (Desa)",
        cara: "Lurah ditunjuk Bupati/Wali Kota; Kepala Desa dipilih warga melalui Pilkades",
        peran: "Melakukan kegiatan pemberdayaan masyarakat dan mengurus warga di wilayahnya.",
        contoh: "Desa disebut nagari di Sumatra Barat, gampong di Aceh, dan kampung di Papua serta Kutai Barat."
      },
      {
        level: 5,
        nama: "Rukun Warga (RW)",
        pemimpin: "Ketua RW",
        cara: "Dibentuk lewat musyawarah warga yang difasilitasi kelurahan atau desa",
        peran: "Menjadi sarana komunikasi dua arah antara masyarakat dengan pemerintah kelurahan atau desa.",
        contoh: "Menurut buku, setiap RW terdiri atas paling sedikit 3 RT dan paling banyak 10 RT."
      },
      {
        level: 6,
        nama: "Rukun Tetangga (RT)",
        pemimpin: "Ketua RT",
        cara: "Dibentuk dari usulan dan musyawarah masyarakat setempat",
        peran: "Wilayah terdekat dengan rumah kita; membantu menyampaikan informasi, kebutuhan, dan aspirasi warga.",
        contoh: "Menurut buku, setiap RT terdiri atas paling sedikit 30 kepala keluarga (KK)."
      }
    ],
    desaKelurahan: [
      { aspek: "Pemimpin", desa: "Kepala Desa", kelurahan: "Lurah" },
      { aspek: "Cara menentukan pemimpin", desa: "Dipilih langsung oleh warga desa melalui Pilkades.", kelurahan: "Ditunjuk oleh bupati atau wali kota." },
      { aspek: "Gambaran wilayah", desa: "Umumnya berada di wilayah perdesaan (kabupaten).", kelurahan: "Kebanyakan berada di wilayah perkotaan (bisa di kota maupun kabupaten; di kota hanya ada kelurahan)." },
      { aspek: "Kegiatan penduduk", desa: "Umumnya bekerja di bidang pertanian dan peternakan.", kelurahan: "Umumnya bekerja sebagai buruh, karyawan, pedagang, pengusaha, dan lainnya." },
      { aspek: "Kehidupan masyarakat", desa: "Ikatan kekeluargaan warga desa umumnya lebih erat.", kelurahan: "Kehidupan masyarakat lebih beragam." }
    ],
    glosarium: [
      { istilah: "Lambang", arti: "Tanda yang mengandung maksud atau makna tertentu yang mencerminkan ciri khas daerah." },
      { istilah: "Logo", arti: "Huruf atau lambang yang mengandung makna tertentu." },
      { istilah: "Hierarki", arti: "Urutan tingkatan atau jenjang jabatan dari yang tertinggi hingga terendah." },
      { istilah: "Aspirasi", arti: "Harapan atau keinginan masyarakat yang disampaikan agar mendapat perhatian." },
      { istilah: "Pilkada", arti: "Pemilihan kepala daerah (bupati atau wali kota) oleh rakyat yang memiliki hak pilih." },
      { istilah: "Pilkades", arti: "Pemilihan kepala desa secara langsung oleh warga desa." }
    ],
    rangkuman: [
      "Setiap daerah memiliki lambang atau logo yang menunjukkan ciri khas dan makna tertentu.",
      "Urutan wilayah dari terbesar ke terkecil adalah provinsi, kota/kabupaten, kecamatan, kelurahan/desa, RW, dan RT.",
      "Kota dipimpin wali kota, kabupaten dipimpin bupati, kecamatan dipimpin camat, kelurahan dipimpin lurah, desa dipimpin kepala desa, RW dipimpin ketua RW, dan RT dipimpin ketua RT.",
      "Pilkada merupakan pemilihan kepala daerah, sedangkan Pilkades merupakan pemilihan kepala desa.",
      "RT dan RW membantu komunikasi dua arah antara warga dan pemerintah desa atau kelurahan.",
      "Lurah dan kepala desa melakukan pemberdayaan masyarakat, camat mengoordinasikannya, dan bupati atau wali kota melindungi serta meningkatkan mutu pelayanan pendidikan dan kesehatan.",
      "Para pemimpin bekerja sama agar wilayah tertata dan kebutuhan masyarakat dapat dilayani."
    ]
  },

  quiz: {
    bab5: [
      {
        bab: "Bab 5",
        q: "Gambar yang menunjukkan letak suatu tempat atau rancangan bangunan disebut ...",
        options: ["Foto", "Denah", "Kompas", "Lambang"],
        answer: 1,
        explain: "Denah adalah gambar yang menunjukkan letak suatu tempat atau susunan bangunan dalam ukuran lebih kecil dari aslinya."
      },
      {
        bab: "Bab 5",
        q: "Berikut ini yang bukan komponen denah adalah ...",
        options: ["Judul denah", "Arah mata angin", "Nama bangunan", "Harga bangunan"],
        answer: 3,
        explain: "Komponen denah meliputi judul denah, nama tempat/bangunan, gambaran lokasi, dan penunjuk arah mata angin. Harga bangunan bukan komponen denah."
      },
      {
        bab: "Bab 5",
        q: "Matahari terbit dari arah ...",
        options: ["Utara", "Selatan", "Timur", "Barat"],
        answer: 2,
        explain: "Matahari selalu terbit dari arah Timur dan terbenam di arah Barat."
      },
      {
        bab: "Bab 5",
        q: "Berikut ini yang termasuk kenampakan buatan adalah ...",
        options: ["Danau", "Jembatan", "Bukit", "Rawa"],
        answer: 1,
        explain: "Jembatan dibangun oleh manusia untuk menghubungkan dua wilayah, sedangkan danau, bukit, dan rawa terbentuk secara alami."
      },
      {
        bab: "Bab 5",
        q: "Bagian daratan yang menjorok ke laut disebut ...",
        options: ["Lembah", "Bukit", "Tanjung", "Muara"],
        answer: 2,
        explain: "Tanjung adalah daratan yang menjorok ke laut. Sebaliknya, bagian laut yang menjorok ke daratan disebut teluk."
      },
      {
        bab: "Bab 5",
        q: "Jika kamu berdiri menghadap ke Utara, arah Timur berada di sebelah ...",
        options: ["Kiri", "Kanan", "Belakang", "Depan"],
        answer: 1,
        explain: "Saat menghadap Utara, sebelah kanan adalah Timur, sebelah kiri adalah Barat, dan di belakang adalah Selatan."
      },
      {
        bab: "Bab 5",
        q: "Bagian sungai yang menjadi tempat sungai berakhir atau bertemu dengan laut disebut ...",
        options: ["Hulu", "Hilir", "Muara", "Selat"],
        answer: 2,
        explain: "Hulu adalah awal sungai, hilir adalah aliran ke tempat lebih rendah, dan muara adalah tempat berakhirnya sungai ke perairan lain seperti laut."
      }
    ],
    bab6: [
      {
        bab: "Bab 6",
        q: "Wilayah yang berada tepat di bawah provinsi adalah ...",
        options: ["Kecamatan", "Kota atau kabupaten", "Desa", "RW"],
        answer: 1,
        explain: "Urutan wilayah dari terbesar adalah Provinsi, lalu Kota atau Kabupaten, Kecamatan, Kelurahan/Desa, RW, dan RT."
      },
      {
        bab: "Bab 6",
        q: "Wilayah kabupaten dipimpin oleh seorang ...",
        options: ["Wali kota", "Camat", "Bupati", "Lurah"],
        answer: 2,
        explain: "Kabupaten dipimpin oleh Bupati, sedangkan wilayah Kota dipimpin oleh Wali Kota."
      },
      {
        bab: "Bab 6",
        q: "Kepala Desa dipilih secara langsung oleh warga desa melalui ...",
        options: ["Pilkada", "Pilkades", "Musyawarah RT", "Penunjukan camat"],
        answer: 1,
        explain: "Pilkades (Pemilihan Kepala Desa) adalah pemilihan kepala desa secara langsung oleh warga desa."
      },
      {
        bab: "Bab 6",
        q: "Urutan wilayah dari yang paling kecil ke lebih besar adalah ...",
        options: [
          "RT, RW, kelurahan/desa, kecamatan",
          "RW, RT, kecamatan, desa",
          "Kecamatan, RT, RW, desa",
          "Desa, RT, RW, kecamatan"
        ],
        answer: 0,
        explain: "Beberapa RT membentuk RW, beberapa RW berada dalam kelurahan/desa, lalu beberapa kelurahan/desa berada dalam kecamatan."
      },
      {
        bab: "Bab 6",
        q: "Tugas utama Ketua RT dan Ketua RW adalah ...",
        options: [
          "Mengoordinasikan camat",
          "Menjadi sarana komunikasi warga dengan kelurahan/desa",
          "Memimpin kabupaten",
          "Memilih bupati"
        ],
        answer: 1,
        explain: "Ketua RT dan Ketua RW menjadi sarana komunikasi dua arah antara masyarakat dengan pemerintah kelurahan atau desa."
      },
      {
        bab: "Bab 6",
        q: "Di Sumatra Barat, sebutan lain untuk wilayah desa adalah ...",
        options: ["Gampong", "Kampung", "Nagari", "Kelurahan"],
        answer: 2,
        explain: "Desa disebut nagari di Sumatra Barat, gampong di Aceh, serta kampung di Papua dan Kutai Barat."
      },
      {
        bab: "Bab 6",
        q: "Menurut ketentuan dalam buku, satu Rukun Warga (RW) terdiri atas ...",
        options: [
          "1 sampai 2 RT",
          "3 sampai 10 RT",
          "15 sampai 20 RT",
          "30 sampai 50 RT"
        ],
        answer: 1,
        explain: "Setiap RT terdiri atas paling sedikit 30 kepala keluarga, sedangkan setiap RW terdiri atas paling sedikit 3 RT dan paling banyak 10 RT."
      }
    ],
    uraian: [
      {
        bab: "Bab 5",
        q: "Jelaskan apa fungsi arah mata angin pada denah!",
        poin: "Arah mata angin (Utara, Selatan, Timur, Barat) membantu pembaca mengetahui orientasi posisi tempat serta menentukan arah rute perjalanan agar tidak tersesat."
      },
      {
        bab: "Bab 5",
        q: "Sebutkan 3 contoh kenampakan alam perairan dan 3 contoh kenampakan buatan!",
        poin: "Perairan: sungai, danau, laut, rawa, teluk, atau selat. Buatan: jembatan, sekolah, rumah, waduk/bendungan, jalan raya, jalan layang, taman, atau terowongan."
      },
      {
        bab: "Bab 6",
        q: "Jelaskan perbedaan desa dan kelurahan!",
        poin: "Desa dipimpin Kepala Desa yang dipilih langsung warga lewat Pilkades dan umumnya di perdesaan/kabupaten. Kelurahan dipimpin Lurah yang ditunjuk bupati/wali kota dan umumnya di perkotaan."
      },
      {
        bab: "Bab 6",
        q: "Mengapa daerah perlu memiliki pemimpin? Jelaskan dengan bahasamu sendiri!",
        poin: "Pemimpin diperlukan agar kehidupan masyarakat teratur, kegiatan warga terkoordinasi, persoalan bersama terselesaikan, aspirasi warga tersampaikan, dan layanan pendidikan serta kesehatan berjalan baik."
      }
    ]
  },

  discussionPrompts: [
    {
      id: "topik-lambang",
      bab: "Bab 6",
      title: "Lambang Daerah Tempat Tinggalku",
      prompt: "Amati lambang kota atau kabupaten tempat tinggalmu. Gambar apa saja yang ada di dalamnya dan ciri khas apa yang ditunjukkan?"
    },
    {
      id: "topik-rute",
      bab: "Bab 5",
      title: "Rute dari Rumah ke Sekolah",
      prompt: "Ceritakan rute perjalananmu dari rumah ke sekolah! Bangunan atau kenampakan alam dan buatan apa saja yang kamu lewati?"
    },
    {
      id: "topik-desa-kelurahan",
      bab: "Bab 6",
      title: "Tinggal di Desa atau Kelurahan?",
      prompt: "Apakah rumahmu berada di desa atau kelurahan? Sebutkan ciri lingkungan dan pekerjaan warga yang sering kamu lihat di sekitar rumahmu."
    },
    {
      id: "topik-pemimpin",
      bab: "Bab 6",
      title: "Mengapa Masyarakat Butuh Pemimpin?",
      prompt: "Menurutmu, apa yang terjadi jika di lingkungan RT, desa, atau kota tidak ada pemimpin? Berikan contoh kegiatan yang membutuhkan pemimpin!"
    },
    {
      id: "topik-denah",
      bab: "Bab 5",
      title: "Membantu Teman yang Tersesat",
      prompt: "Jika ada teman baru yang belum tahu jalan menuju sekolah, bagaimana cara kamu menjelaskannya menggunakan denah dan arah mata angin?"
    }
  ],

  games: {
    // Peta 5x5 untuk Misi Cari Jalan (row 0 = Utara, row 4 = Selatan; col 0 = Barat, col 4 = Timur)
    mapGrid: [
      [
        { label: "Bukit", type: "land" },
        { label: "Rumah Mia", type: "land" },
        { label: "Sungai", type: "water" },
        { label: "SDN 1 Sidosari", type: "goal" },
        { label: "Taman", type: "land" }
      ],
      [
        { label: "Jl. Kedawung", type: "land" },
        { label: "Toko Buku", type: "land" },
        { label: "Jembatan", type: "bridge" },
        { label: "Jl. Sucipto", type: "land" },
        { label: "Pos RT", type: "land" }
      ],
      [
        { label: "Rumah Ian", type: "land" },
        { label: "Lapangan", type: "land" },
        { label: "Sungai", type: "water" },
        { label: "Klinik", type: "land" },
        { label: "Balai Desa", type: "land" }
      ],
      [
        { label: "Kebun", type: "land" },
        { label: "Jl. Garontalo", type: "land" },
        { label: "Jembatan", type: "bridge" },
        { label: "Pasar", type: "land" },
        { label: "Masjid", type: "land" }
      ],
      [
        { label: "Rumah Sinta", type: "land" },
        { label: "Sawah", type: "land" },
        { label: "Sungai", type: "water" },
        { label: "Halte", type: "land" },
        { label: "Waduk", type: "land" }
      ]
    ],
    mapMissions: [
      {
        title: "Misi 1: Bantu Ian ke SDN 1 Sidosari",
        brief: "Mulai dari Rumah Ian. Pergi ke Utara lalu ke Timur melewati Jembatan untuk sampai ke SDN 1 Sidosari. Ingat, kamu tidak bisa berjalan melewati petak Sungai tanpa Jembatan!",
        start: { r: 2, c: 0 },
        goal: { r: 0, c: 3 }
      },
      {
        title: "Misi 2: Antar Sinta ke Balai Desa",
        brief: "Mulai dari Rumah Sinta di pojok Barat Daya. Menuju ke Utara lalu menyeberang ke Timur melewati Jembatan bawah untuk sampai di Balai Desa.",
        start: { r: 4, c: 0 },
        goal: { r: 2, c: 4 }
      },
      {
        title: "Misi 3: Kunjungi Rumah Mia dari Pasar",
        brief: "Mulai dari Pasar. Bergeraklah ke arah Barat dan Utara melewati Jembatan untuk mengunjungi Rumah Mia di sisi Utara.",
        start: { r: 3, c: 3 },
        goal: { r: 0, c: 1 }
      }
    ],
    kenampakanCards: [
      { nama: "Gunung", kategori: "daratan", info: "Gunung adalah bagian daratan yang menjulang tinggi secara alami." },
      { nama: "Jembatan", kategori: "buatan", info: "Jembatan dibuat manusia untuk menghubungkan dua wilayah di atas sungai atau jalan." },
      { nama: "Danau", kategori: "perairan", info: "Danau adalah genangan air luas yang dikelilingi daratan secara alami." },
      { nama: "Tanjung", kategori: "daratan", info: "Tanjung adalah bagian daratan yang menjorok ke arah laut." },
      { nama: "Waduk", kategori: "buatan", info: "Waduk merupakan tempat penampungan air buatan manusia." },
      { nama: "Teluk", kategori: "perairan", info: "Teluk adalah bagian laut yang menjorok ke arah daratan." },
      { nama: "Lembah", kategori: "daratan", info: "Lembah adalah daerah daratan rendah di antara bukit atau gunung." },
      { nama: "Terowongan", kategori: "buatan", info: "Terowongan dibangun manusia untuk menembus bukit atau bawah tanah." },
      { nama: "Selat", kategori: "perairan", info: "Selat adalah perairan alami yang berada di antara dua pulau." },
      { nama: "Pantai", kategori: "daratan", info: "Pantai termasuk kenampakan daratan di perbatasan darat dan laut." },
      { nama: "Jalan Layang", kategori: "buatan", info: "Jalan layang adalah sarana transportasi yang dibangun manusia." },
      { nama: "Rawa", kategori: "perairan", info: "Rawa adalah daerah alami yang tergenang air dengan tumbuhan lingkungan basah." }
    ],
    wilayahOrder: [
      { id: "provinsi", nama: "Provinsi", pemimpin: "Dipimpin Gubernur" },
      { id: "kotakab", nama: "Kota atau Kabupaten", pemimpin: "Dipimpin Wali Kota atau Bupati" },
      { id: "kecamatan", nama: "Kecamatan", pemimpin: "Dipimpin Camat" },
      { id: "desakel", nama: "Kelurahan atau Desa", pemimpin: "Dipimpin Lurah atau Kepala Desa" },
      { id: "rw", nama: "Rukun Warga (RW)", pemimpin: "Dipimpin Ketua RW" },
      { id: "rt", nama: "Rukun Tetangga (RT)", pemimpin: "Dipimpin Ketua RT" }
    ],
    roleCases: [
      {
        kasus: "Warga di kompleks perumahan ingin menyampaikan usulan kerja bakti dan penerangan jalan kepada kantor kelurahan.",
        pilihan: ["Ketua RT / Ketua RW", "Camat", "Bupati / Wali Kota", "Gubernur"],
        answer: 0,
        explain: "Ketua RT dan Ketua RW bertugas menjadi sarana komunikasi dua arah antara masyarakat dengan pemerintah kelurahan atau desa."
      },
      {
        kasus: "Seluruh warga desa berkumpul di balai desa untuk mengikuti Pilkades memilih pemimpin desa mereka secara langsung.",
        pilihan: ["Lurah", "Kepala Desa", "Camat", "Wali Kota"],
        answer: 1,
        explain: "Kepala Desa dipilih langsung oleh warga desa melalui Pilkades, sedangkan Lurah ditunjuk oleh bupati atau wali kota."
      },
      {
        kasus: "Beberapa desa dan kelurahan membutuhkan koordinasi bersama untuk melaksanakan program pemberdayaan masyarakat lintas desa.",
        pilihan: ["Ketua RT", "Kepala Desa", "Camat", "Ketua RW"],
        answer: 2,
        explain: "Camat memimpin kecamatan dan bertugas mengoordinasikan kegiatan pemberdayaan masyarakat di wilayah kecamatan."
      },
      {
        kasus: "Pemerintah daerah membangun dan meningkatkan layanan sekolah serta puskesmas untuk seluruh warga di wilayah kabupaten.",
        pilihan: ["Ketua RW", "Lurah", "Camat", "Bupati / Wali Kota"],
        answer: 3,
        explain: "Bupati dan Wali Kota bertugas melindungi masyarakat, meningkatkan mutu kehidupan, serta menyelenggarakan pelayanan pendidikan dan kesehatan."
      },
      {
        kasus: "Kantor kelurahan di wilayah perkotaan menjalankan program pelatihan keterampilan dan pemberdayaan warga setempat.",
        pilihan: ["Lurah / Kepala Desa", "Ketua RT", "Gubernur", "Bupati"],
        answer: 0,
        explain: "Lurah dan Kepala Desa bertugas melakukan kegiatan pemberdayaan masyarakat di wilayah kelurahan atau desanya."
      },
      {
        kasus: "Rakyat di suatu kota menggunakan hak pilihnya dalam Pilkada untuk menentukan pemimpin kota selama lima tahun ke depan.",
        pilihan: ["Camat", "Lurah", "Wali Kota", "Ketua RW"],
        answer: 2,
        explain: "Melalui Pilkada, masyarakat kota memilih Wali Kota, sedangkan masyarakat kabupaten memilih Bupati."
      }
    ]
  },

  defaultProfile: {
    kelompok: "Kelompok 1",
    kelas: "PGMI 7A",
    mapel: "IPAS Kelas III SD/MI (Bab 5 dan Bab 6)",
    tema: "Petualangan Bolang Menjelajahi Indonesia",
    kampus: "[NAMA KAMPUS MENYUSUL]",
    dosen: "[DOSEN PENGAMPU MENYUSUL]",
    matkul: "[NAMA MATA KULIAH MENYUSUL]",
    members: [
      { id: 1, nama: "[NAMA ANGGOTA 1 MENYUSUL]", nim: "[NIM MENYUSUL]", peran: "Anggota Kelompok 1" },
      { id: 2, nama: "[NAMA ANGGOTA 2 MENYUSUL]", nim: "[NIM MENYUSUL]", peran: "Anggota Kelompok 1" },
      { id: 3, nama: "[NAMA ANGGOTA 3 MENYUSUL]", nim: "[NIM MENYUSUL]", peran: "Anggota Kelompok 1" },
      { id: 4, nama: "[NAMA ANGGOTA 4 MENYUSUL]", nim: "[NIM MENYUSUL]", peran: "Anggota Kelompok 1" },
      { id: 5, nama: "[NAMA ANGGOTA 5 MENYUSUL]", nim: "[NIM MENYUSUL]", peran: "Anggota Kelompok 1" }
    ]
  }
};
