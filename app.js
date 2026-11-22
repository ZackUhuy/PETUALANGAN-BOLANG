(() => {
  const DATA = window.BOLANG_DATA;
  const VALID_ROUTES = ["cover", "menu", "cp", "tp", "bab5", "bab6", "kuis", "diskusi", "games", "profil"];

  const STORAGE_KEYS = {
    sound: "bolang_ipas_sound",
    bgm: "bolang_ipas_bgm",
    progress: "bolang_ipas_progress",
    discussions: "bolang_ipas_discussions",
    miniProject: "bolang_ipas_bab6_project",
    profile: "bolang_ipas_profile"
  };

  const state = {
    route: "cover",
    soundEnabled: true,
    bgmEnabled: false,
    isSpeaking: false,
    audioNotice: "",
    progress: {
      bab5: false,
      bab6: false,
      kuis: false,
      gameMap: false,
      gameSort: false,
      gameLadder: false,
      gameRole: false
    },
    cpShowFull: false,
    tpTab: "bab5",
    tpShowDetail: false,
    bab5Slide: 0,
    bab5Room: "tamu",
    bab5Compass: "U",
    bab5FeatureTab: "daratan",
    bab5Flipped: {},
    bab6Slide: 0,
    bab6Level: 1,
    bab6Flipped: {},
    quizMode: "bab5",
    quizQuestions: [],
    quizIndex: 0,
    quizScore: 0,
    quizSelected: null,
    quizFinished: false,
    essayOpen: {},
    discussionTopic: DATA.discussionPrompts[0].id,
    discussionFilter: "all",
    discussionSearch: "",
    discussionLoading: false,
    discussionError: "",
    gameTab: "map",
    mapMissionIdx: 0,
    mapPos: { r: 2, c: 0 },
    mapSteps: 0,
    mapMsg: "",
    mapDone: false,
    sortIndex: 0,
    sortScore: 0,
    sortFeedback: null,
    sortDone: false,
    ladderItems: [],
    ladderChecked: false,
    ladderScore: 0,
    roleIndex: 0,
    roleScore: 0,
    roleSelected: null,
    roleDone: false
  };

  let audioCtx = null;
  let bgmTimer = null;
  let bgmStep = 0;
  let lastFocusedBeforeModal = null;
  let lastDrawerTrigger = null;

  const BGM_MELODY = [
    523.25, 659.25, 783.99, 659.25,
    587.33, 659.25, 523.25, 0,
    587.33, 659.25, 783.99, 880.0,
    783.99, 659.25, 587.33, 0
  ];
  const BGM_BASS = [261.63, 293.66, 329.63, 293.66];

  function safeGetStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function safeSetStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function withAudioContext(fn) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    try {
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === "suspended") {
        audioCtx.resume().then(() => fn(audioCtx)).catch(() => {});
      } else {
        fn(audioCtx);
      }
    } catch {
      // Abaikan jika browser membatasi Web Audio API.
    }
  }

  function scheduleEnvelopeNote(ctx, freq, start, dur, type = "sine", peakGain = 0.14) {
    if (!freq) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  function playTone(kind) {
    if (!state.soundEnabled) return;
    withAudioContext((ctx) => {
      const now = ctx.currentTime + 0.005;
      if (kind === "nav") {
        scheduleEnvelopeNote(ctx, 392.0, now, 0.06, "triangle", 0.12);
        scheduleEnvelopeNote(ctx, 523.25, now + 0.04, 0.08, "sine", 0.11);
      } else if (kind === "correct") {
        scheduleEnvelopeNote(ctx, 523.25, now, 0.15, "sine", 0.18);
        scheduleEnvelopeNote(ctx, 659.25, now + 0.1, 0.22, "sine", 0.18);
      } else if (kind === "wrong") {
        scheduleEnvelopeNote(ctx, 277.18, now, 0.16, "triangle", 0.15);
        scheduleEnvelopeNote(ctx, 220.0, now + 0.13, 0.2, "triangle", 0.14);
      } else if (kind === "step") {
        scheduleEnvelopeNote(ctx, 493.88, now, 0.08, "sine", 0.13);
      } else if (kind === "win") {
        scheduleEnvelopeNote(ctx, 523.25, now, 0.13, "sine", 0.18);
        scheduleEnvelopeNote(ctx, 659.25, now + 0.1, 0.13, "sine", 0.18);
        scheduleEnvelopeNote(ctx, 783.99, now + 0.2, 0.15, "sine", 0.19);
        scheduleEnvelopeNote(ctx, 1046.5, now + 0.32, 0.3, "sine", 0.2);
      }
    });
  }

  function playBgmTick() {
    if (!state.bgmEnabled || document.hidden) return;
    withAudioContext((ctx) => {
      const now = ctx.currentTime + 0.01;
      const duck = state.isSpeaking ? 0.35 : 1;
      const melFreq = BGM_MELODY[bgmStep % BGM_MELODY.length];
      if (melFreq) {
        scheduleEnvelopeNote(ctx, melFreq, now, 0.28, "sine", 0.055 * duck);
        scheduleEnvelopeNote(ctx, melFreq * 2, now, 0.14, "triangle", 0.015 * duck);
      }
      if (bgmStep % 4 === 0) {
        const bassFreq = BGM_BASS[Math.floor((bgmStep % 16) / 4)];
        scheduleEnvelopeNote(ctx, bassFreq, now, 0.55, "triangle", 0.04 * duck);
      }
      bgmStep = (bgmStep + 1) % BGM_MELODY.length;
    });
  }

  function startBgm() {
    stopBgm();
    if (!state.bgmEnabled) return;
    playBgmTick();
    bgmTimer = window.setInterval(playBgmTick, 360);
  }

  function stopBgm() {
    if (bgmTimer !== null) {
      window.clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  function syncReadButtonState() {
    const btn = document.getElementById("read-toggle");
    if (!btn) return;
    btn.setAttribute("aria-pressed", String(state.isSpeaking));
    btn.setAttribute("aria-label", state.isSpeaking ? "Hentikan narasi suara" : "Bacakan halaman ini");
    const svg = btn.querySelector("svg");
    if (svg) {
      svg.innerHTML = state.isSpeaking
        ? `<rect x="6" y="6" width="12" height="12" rx="2"/>`
        : `<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/>`;
    }
    const span = btn.querySelector("span");
    if (span) span.textContent = state.isSpeaking ? "Stop" : "Bacakan";
  }

  function stopNarration(shouldSync = false) {
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Abaikan bila speechSynthesis sedang tidak aktif.
      }
    }
    if (state.isSpeaking) {
      state.isSpeaking = false;
      if (shouldSync) syncReadButtonState();
    }
  }

  function getCurrentNarrationText() {
    switch (state.route) {
      case "cover":
        return "Halo teman-teman! Selamat datang di Bolang Petualang, media belajar IPAS kelas 3 SD dan MI. Ayo tekan tombol Mulai Petualangan untuk menjelajahi Indonesia!";
      case "menu":
        return "Ini adalah Peta Petualangan Bolang. Pilih salah satu dari delapan pos: Capaian Pembelajaran, Tujuan Pembelajaran tiap bab, Materi Bab 5, Materi Bab 6, Kuis, Ruang Diskusi, Games, atau Profil Kita.";
      case "cp":
        return "Capaian Pembelajaran IPAS Fase B. Pada akhir Fase B, kamu akan memahami lingkungan sekitar lewat denah dan bentang alam, serta mengenal peran pemimpin di masyarakat melalui enam langkah pengamatan.";
      case "tp":
        return state.tpTab === "bab5"
          ? "Tujuan Pembelajaran Bab 5 Denah dan Peta. Satu, menyebutkan empat arah mata angin. Dua, menunjukkan posisi ruangan pada denah. Tiga, menjelaskan fungsi denah dan peta. Empat, mengenali simbol peta. Lima, membuat denah sederhana."
          : "Tujuan Pembelajaran Bab 6 Pemerintahan Daerah. Satu, mengurutkan wilayah dari desa sampai kabupaten atau kota. Dua, menjelaskan peran pemimpin daerah. Tiga, menghubungkan layanan kantor daerah dengan kebutuhan warga. Empat, menentukan pejabat yang tepat untuk membantu warga.";
      case "bab5": {
        const texts = [
          "Kartu 1, Denah Rumahku. Denah adalah gambar letak tempat atau ruangan dalam ukuran lebih kecil. Klik ruangan pada denah rumah untuk mengenal fungsinya!",
          "Kartu 2, Arah Mata Angin dan Kompas. Matahari terbit dari Timur dan terbenam di Barat. Saat menghadap Utara, kananmu Timur dan kirimu Barat. Coba putar kompasnya!",
          "Kartu 3, Kenampakan Alam. Terbentuk alami, terbagi menjadi daratan seperti gunung, bukit, lembah, tanjung, pantai, dan perairan seperti sungai, danau, rawa, laut, teluk, selat.",
          "Kartu 4, Kenampakan Buatan dan Simbol Denah. Kenampakan buatan dibangun manusia, seperti rumah, sekolah, jembatan, waduk, taman, dan jalan raya.",
          "Kartu 5, Tebak Cepat Bab 5. Ketuk kartu pertanyaan untuk membalik dan melihat jawabannya!"
        ];
        return texts[state.bab5Slide] || texts[0];
      }
      case "bab6": {
        const texts = [
          "Kartu 1, Lambang Daerah dan Ibu Kota. Setiap daerah punya lambang khas. Ibu kota menjadi pusat pemerintahan, pendidikan, informasi, dan ekonomi.",
          "Kartu 2, Desa, Kelurahan, dan RT RW. Desa dipimpin Kepala Desa lewat Pilkades, Kelurahan dipimpin Lurah yang ditunjuk. Satu RT minimal 30 keluarga, satu RW terdiri dari 3 sampai 10 RT.",
          "Kartu 3, Tangga Wilayah dari Provinsi sampai RT. Klik setiap tingkatan wilayah untuk mengenal pemimpin dan tugasnya.",
          "Kartu 4, Tugas Pemimpin, Pilkada, dan Pilkades. RT RW menghubungkan warga, Lurah dan Kepala Desa memberdayakan warga, Camat mengoordinasikan kecamatan, Bupati dan Wali Kota melayani pendidikan dan kesehatan.",
          "Kartu 5, Kartu Istilah Penting dan Wilayah Tempat Tinggalku. Ketuk kartu untuk melihat arti setiap istilah!"
        ];
        return texts[state.bab6Slide] || texts[0];
      }
      case "kuis": {
        if (state.quizFinished) return `Hebat! Kuis selesai dengan benar ${state.quizScore} dari ${state.quizQuestions.length} soal.`;
        const q = state.quizQuestions[state.quizIndex];
        return q ? `Soal ${state.quizIndex + 1}. ${q.q} A: ${q.options[0]}. B: ${q.options[1]}. C: ${q.options[2]}. D: ${q.options[3]}.` : "Kuis Bolang Petualang.";
      }
      case "diskusi": {
        const p = DATA.discussionPrompts.find((x) => x.id === state.discussionTopic) || DATA.discussionPrompts[0];
        return `Ruang Diskusi. Topik: ${p.title}. ${p.prompt}`;
      }
      case "games":
        return "Ayo bermain empat game seru Bolang: Misi Cari Jalan, Pilah Kenampakan, Susun Wilayah, dan Siapa yang Bertugas!";
      case "profil":
        return "Profil Kita. Media pembelajaran Bolang Petualang IPAS Kelas 3 ini disusun oleh Kelompok 1, Kelas PGMI 7A.";
      default:
        return "Bolang Petualang, IPAS Kelas 3 SD dan MI.";
    }
  }

  function toggleNarration() {
    if (!("speechSynthesis" in window) || typeof window.SpeechSynthesisUtterance === "undefined") {
      state.audioNotice = "Browser ini belum mendukung baca suara otomatis. Kamu tetap bisa memakai efek suara dan musik.";
      renderCurrentView();
      return;
    }
    if (state.isSpeaking) {
      stopNarration(true);
      return;
    }
    state.audioNotice = "";
    try {
      window.speechSynthesis.cancel();
      const utter = new window.SpeechSynthesisUtterance(getCurrentNarrationText());
      utter.lang = "id-ID";
      utter.rate = 0.96;
      utter.pitch = 1.05;
      const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      const idVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("id"));
      if (idVoice) utter.voice = idVoice;
      utter.onend = () => {
        state.isSpeaking = false;
        syncReadButtonState();
      };
      utter.onerror = () => {
        state.isSpeaking = false;
        syncReadButtonState();
      };
      state.isSpeaking = true;
      syncReadButtonState();
      window.speechSynthesis.speak(utter);
    } catch {
      state.isSpeaking = false;
      state.audioNotice = "Tidak dapat memulai baca suara pada browser ini.";
      renderCurrentView();
    }
  }

  function loadInitialState() {
    state.soundEnabled = Boolean(safeGetStorage(STORAGE_KEYS.sound, true));
    const savedProgress = safeGetStorage(STORAGE_KEYS.progress, null);
    if (savedProgress && typeof savedProgress === "object") {
      state.progress = { ...state.progress, ...savedProgress };
    }
    initQuiz("bab5");
    initMapMission(0);
    resetLadderGame();
  }

  function markProgress(key) {
    if (!state.progress[key]) {
      state.progress[key] = true;
      safeSetStorage(STORAGE_KEYS.progress, state.progress);
      updateProgressIndicators();
    }
  }

  function getProgressSummary() {
    const list = [
      state.progress.bab5,
      state.progress.bab6,
      state.progress.kuis,
      state.progress.gameMap,
      state.progress.gameSort || state.progress.gameLadder,
      state.progress.gameRole
    ];
    const done = list.filter(Boolean).length;
    return { done, total: list.length, pct: Math.round((done / list.length) * 100) };
  }

  function updateProgressIndicators() {
    const s = getProgressSummary();
    const drawerText = document.getElementById("drawer-progress-text");
    if (drawerText) drawerText.textContent = `Progres belajar: ${s.done} dari ${s.total} misi selesai`;
  }

  // Kumpulan ilustrasi kartun warna-warni khusus anak kelas 3 SD
  function cartoonArt(name, size = 60) {
    const arts = {
      compass: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="#FFD54F" stroke="#4A2107" stroke-width="3.5"/><circle cx="32" cy="32" r="20" fill="#FFFDF5" stroke="#8C4514" stroke-width="2"/><polygon points="32,12 38,32 32,29 26,32" fill="#D94E2A" stroke="#4A2107" stroke-width="1.5"/><polygon points="32,52 38,32 32,35 26,32" fill="#1A5FB4" stroke="#4A2107" stroke-width="1.5"/><circle cx="32" cy="32" r="4" fill="#FFD54F" stroke="#4A2107" stroke-width="2"/></svg>`,
      target: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><circle cx="30" cy="34" r="22" fill="#D94E2A" stroke="#4A2107" stroke-width="3"/><circle cx="30" cy="34" r="15" fill="#FFFDF5" stroke="#4A2107" stroke-width="2.5"/><circle cx="30" cy="34" r="8" fill="#D94E2A" stroke="#4A2107" stroke-width="2"/><path d="M54 10L32 32" stroke="#4A2107" stroke-width="4" stroke-linecap="round"/><polygon points="48,8 56,8 56,16 50,14" fill="#38BDF8" stroke="#4A2107" stroke-width="2"/></svg>`,
      map: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><polygon points="6,16 23,10 41,16 58,10 58,48 41,54 23,48 6,54" fill="#86EFAC" stroke="#4A2107" stroke-width="3" stroke-linejoin="round"/><polygon points="23,10 41,16 41,54 23,48" fill="#60A5FA" stroke="#4A2107" stroke-width="2.5"/><path d="M44 10C38 10 34 14 34 20C34 28 44 36 44 36C44 36 54 28 54 20C54 14 50 10 44 10Z" fill="#EF4444" stroke="#4A2107" stroke-width="2.5"/><circle cx="44" cy="20" r="4" fill="#FFFFFF"/></svg>`,
      civic: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="10" y="28" width="44" height="28" fill="#FFFDF5" stroke="#4A2107" stroke-width="3"/><polygon points="6,28 32,10 58,28" fill="#D94E2A" stroke="#4A2107" stroke-width="3" stroke-linejoin="round"/><rect x="26" y="38" width="12" height="18" fill="#9B5218" stroke="#4A2107" stroke-width="2.5"/><rect x="15" y="34" width="7" height="9" fill="#60A5FA" stroke="#4A2107" stroke-width="2"/><rect x="42" y="34" width="7" height="9" fill="#60A5FA" stroke="#4A2107" stroke-width="2"/><circle cx="32" cy="21" r="4" fill="#FFD54F" stroke="#4A2107" stroke-width="1.8"/></svg>`,
      quiz: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><circle cx="32" cy="30" r="22" fill="#FFFDF5" stroke="#4A2107" stroke-width="3.5"/><path d="M22 50L16 58L28 52" fill="#FFFDF5" stroke="#4A2107" stroke-width="3" stroke-linejoin="round"/><path d="M25 23C25 18 28 16 32 16C36 16 39 18 39 22C39 26 34 27 33 31V33" fill="none" stroke="#D94E2A" stroke-width="5" stroke-linecap="round"/><circle cx="33" cy="40" r="3" fill="#D94E2A"/></svg>`,
      chat: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="8" y="10" width="38" height="26" rx="12" fill="#60A5FA" stroke="#4A2107" stroke-width="3"/><circle cx="20" cy="23" r="3" fill="#FFFFFF"/><circle cx="28" cy="23" r="3" fill="#FFFFFF"/><circle cx="36" cy="23" r="3" fill="#FFFFFF"/><rect x="22" y="30" width="34" height="24" rx="11" fill="#FFD54F" stroke="#4A2107" stroke-width="3"/><line x1="30" y1="40" x2="48" y2="40" stroke="#4A2107" stroke-width="3" stroke-linecap="round"/><line x1="30" y1="47" x2="43" y2="47" stroke="#4A2107" stroke-width="3" stroke-linecap="round"/></svg>`,
      game: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="8" y="18" width="48" height="30" rx="15" fill="#2563EB" stroke="#4A2107" stroke-width="3.5"/><line x1="22" y1="26" x2="22" y2="40" stroke="#FFFDF5" stroke-width="4" stroke-linecap="round"/><line x1="15" y1="33" x2="29" y2="33" stroke="#FFFDF5" stroke-width="4" stroke-linecap="round"/><circle cx="42" cy="29" r="3.5" fill="#FFD54F" stroke="#4A2107" stroke-width="1.5"/><circle cx="48" cy="36" r="3.5" fill="#4ADE80" stroke="#4A2107" stroke-width="1.5"/></svg>`,
      group: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><circle cx="22" cy="24" r="9" fill="#FDBA74" stroke="#4A2107" stroke-width="3"/><circle cx="42" cy="24" r="9" fill="#FDBA74" stroke="#4A2107" stroke-width="3"/><path d="M9 52C9 42 15 37 22 37C29 37 35 42 35 52" fill="#35A847" stroke="#4A2107" stroke-width="3"/><path d="M29 52C29 42 35 37 42 37C49 37 55 42 55 52" fill="#D94E2A" stroke="#4A2107" stroke-width="3"/></svg>`,
      book: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><path d="M8 16C16 14 26 16 32 20C38 16 48 14 56 16V48C48 46 38 48 32 52C26 48 16 46 8 48Z" fill="#FFFDF5" stroke="#4A2107" stroke-width="3" stroke-linejoin="round"/><line x1="32" y1="20" x2="32" y2="52" stroke="#4A2107" stroke-width="3"/><rect x="42" y="16" width="6" height="16" fill="#EF4444" stroke="#4A2107" stroke-width="2"/></svg>`,
      house: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><polygon points="8,30 32,10 56,30" fill="#D94E2A" stroke="#4A2107" stroke-width="3" stroke-linejoin="round"/><rect x="14" y="30" width="36" height="24" fill="#FFF5D6" stroke="#4A2107" stroke-width="3"/><rect x="27" y="40" width="10" height="14" fill="#9B5218" stroke="#4A2107" stroke-width="2.5"/><rect x="18" y="35" width="7" height="7" fill="#60A5FA" stroke="#4A2107" stroke-width="2"/><rect x="39" y="35" width="7" height="7" fill="#60A5FA" stroke="#4A2107" stroke-width="2"/></svg>`,
      houseBuilding: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="32" y="12" width="24" height="44" rx="2" fill="#93C5FD" stroke="#4A2107" stroke-width="2.8"/><rect x="37" y="18" width="5" height="6" fill="#FFFFFF" stroke="#4A2107" stroke-width="1.5"/><rect x="46" y="18" width="5" height="6" fill="#FFFFFF" stroke="#4A2107" stroke-width="1.5"/><rect x="37" y="28" width="5" height="6" fill="#FFFFFF" stroke="#4A2107" stroke-width="1.5"/><rect x="46" y="28" width="5" height="6" fill="#FFFFFF" stroke="#4A2107" stroke-width="1.5"/><rect x="41" y="42" width="7" height="14" fill="#1E3A8A" stroke="#4A2107" stroke-width="1.8"/><polygon points="6,36 22,22 38,36" fill="#D94E2A" stroke="#4A2107" stroke-width="2.8" stroke-linejoin="round"/><rect x="10" y="36" width="24" height="20" fill="#FFF5D6" stroke="#4A2107" stroke-width="2.8"/><rect x="18" y="44" width="8" height="12" fill="#9B5218" stroke="#4A2107" stroke-width="2"/></svg>`,
      school: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="8" y="28" width="48" height="26" fill="#FEF3C7" stroke="#4A2107" stroke-width="3"/><polygon points="6,28 32,12 58,28" fill="#DC2626" stroke="#4A2107" stroke-width="3" stroke-linejoin="round"/><rect x="26" y="38" width="12" height="16" fill="#9B5218" stroke="#4A2107" stroke-width="2.5"/><rect x="13" y="35" width="8" height="8" fill="#60A5FA" stroke="#4A2107" stroke-width="1.8"/><rect x="43" y="35" width="8" height="8" fill="#60A5FA" stroke="#4A2107" stroke-width="1.8"/><line x1="32" y1="3" x2="32" y2="12" stroke="#4A2107" stroke-width="2.5"/><rect x="32" y="3" width="12" height="4" fill="#EF4444" stroke="#4A2107" stroke-width="1.4"/><rect x="32" y="7" width="12" height="4" fill="#FFFFFF" stroke="#4A2107" stroke-width="1.4"/></svg>`,
      titleSign: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="28" y="42" width="8" height="16" rx="2" fill="#9B5218" stroke="#4A2107" stroke-width="2.5"/><rect x="6" y="14" width="52" height="30" rx="8" fill="#C67A30" stroke="#4A2107" stroke-width="3"/><rect x="12" y="20" width="40" height="18" rx="4" fill="#FFF5D6" stroke="#4A2107" stroke-width="2"/><line x1="18" y1="26" x2="46" y2="26" stroke="#B83B1A" stroke-width="3.5" stroke-linecap="round"/><line x1="22" y1="33" x2="42" y2="33" stroke="#8C4514" stroke-width="2.5" stroke-linecap="round"/></svg>`,
      floorplan: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="6" y="10" width="52" height="44" rx="6" fill="#FFFDF5" stroke="#4A2107" stroke-width="3"/><rect x="10" y="14" width="22" height="18" fill="#DCFCE7" stroke="#4A2107" stroke-width="2"/><rect x="32" y="14" width="22" height="18" fill="#FCECE6" stroke="#4A2107" stroke-width="2"/><rect x="10" y="32" width="26" height="18" fill="#FFF5D6" stroke="#4A2107" stroke-width="2"/><rect x="36" y="32" width="18" height="18" fill="#DCF2FC" stroke="#4A2107" stroke-width="2"/><rect x="14" y="18" width="9" height="10" rx="2" fill="#60A5FA" stroke="#4A2107" stroke-width="1.4"/><path d="M47 19C43.5 19 41 21.5 41 25C41 29.5 47 35 47 35C47 35 53 29.5 53 25C53 21.5 50.5 19 47 19Z" fill="#EF4444" stroke="#4A2107" stroke-width="2"/><circle cx="47" cy="25" r="2.2" fill="#FFFFFF"/></svg>`,
      denahMap: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><path d="M6 16C14 14 26 15 32 19C38 15 50 14 58 16V49C50 47 38 48 32 52C26 48 14 47 6 49Z" fill="#FFFDF5" stroke="#4A2107" stroke-width="3" stroke-linejoin="round"/><line x1="32" y1="19" x2="32" y2="52" stroke="#4A2107" stroke-width="2.5"/><rect x="11" y="23" width="16" height="18" fill="#FFF5D6" stroke="#4A2107" stroke-width="1.8"/><line x1="19" y1="23" x2="19" y2="41" stroke="#4A2107" stroke-width="1.5"/><line x1="11" y1="32" x2="27" y2="32" stroke="#4A2107" stroke-width="1.5"/><rect x="37" y="23" width="16" height="18" rx="2" fill="#BAE6FD" stroke="#4A2107" stroke-width="1.8"/><path d="M39 36 Q44 26 51 31 L51 39 L39 39Z" fill="#4ADE80"/><circle cx="48" cy="28" r="2.6" fill="#EF4444" stroke="#4A2107" stroke-width="1.2"/></svg>`,
      drawmap: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="6" y="10" width="42" height="44" rx="5" fill="#FFFDF5" stroke="#4A2107" stroke-width="3"/><rect x="12" y="18" width="14" height="12" fill="#DCFCE7" stroke="#4A2107" stroke-width="1.8"/><rect x="26" y="18" width="16" height="12" fill="#FFF5D6" stroke="#4A2107" stroke-width="1.8"/><rect x="12" y="30" width="30" height="16" fill="#DCF2FC" stroke="#4A2107" stroke-width="1.8"/><g transform="translate(46,38) rotate(-38)"><rect x="-4" y="-18" width="8" height="24" rx="1.5" fill="#FFD54F" stroke="#4A2107" stroke-width="2"/><polygon points="-4,6 4,6 0,14" fill="#FDBA74" stroke="#4A2107" stroke-width="1.8"/><rect x="-4" y="-22" width="8" height="5" rx="1.5" fill="#EF4444" stroke="#4A2107" stroke-width="1.8"/></g></svg>`,
      hierarchy: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="18" y="6" width="28" height="13" rx="4" fill="#D94E2A" stroke="#4A2107" stroke-width="2.5"/><line x1="25" y1="12.5" x2="39" y2="12.5" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/><line x1="32" y1="19" x2="32" y2="25" stroke="#4A2107" stroke-width="2.5"/><rect x="12" y="25" width="40" height="13" rx="4" fill="#FFD54F" stroke="#4A2107" stroke-width="2.5"/><line x1="21" y1="31.5" x2="43" y2="31.5" stroke="#4A2107" stroke-width="2.5" stroke-linecap="round"/><line x1="32" y1="38" x2="32" y2="44" stroke="#4A2107" stroke-width="2.5"/><rect x="6" y="44" width="52" height="14" rx="4" fill="#35A847" stroke="#4A2107" stroke-width="2.5"/><line x1="16" y1="51" x2="48" y2="51" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/></svg>`,
      leaders: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><circle cx="14" cy="24" r="7" fill="#FDBA74" stroke="#4A2107" stroke-width="2.2"/><rect x="7" y="14" width="14" height="5" rx="2" fill="#1F2937" stroke="#4A2107" stroke-width="1.6"/><path d="M5 50C5 40 9 36 14 36C19 36 23 40 23 50Z" fill="#C8A265" stroke="#4A2107" stroke-width="2.2"/><circle cx="50" cy="24" r="7" fill="#FDBA74" stroke="#4A2107" stroke-width="2.2"/><path d="M42 18Q50 11 58 18Z" fill="#1E293B" stroke="#4A2107" stroke-width="1.6"/><path d="M41 50C41 40 45 36 50 36C55 36 59 40 59 50Z" fill="#FFFFFF" stroke="#4A2107" stroke-width="2.2"/><circle cx="32" cy="21" r="8.5" fill="#FDBA74" stroke="#4A2107" stroke-width="2.5"/><path d="M22 16Q32 9 42 16Z" fill="#75360C" stroke="#4A2107" stroke-width="2"/><path d="M20 53C20 42 25 36 32 36C39 36 44 42 44 53Z" fill="#1A5FB4" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      services: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><polygon points="4,28 19,14 34,28" fill="#D94E2A" stroke="#4A2107" stroke-width="2.5" stroke-linejoin="round"/><rect x="7" y="28" width="24" height="26" fill="#FFF5D6" stroke="#4A2107" stroke-width="2.5"/><rect x="15" y="40" width="8" height="14" fill="#9B5218" stroke="#4A2107" stroke-width="2"/><rect x="33" y="22" width="27" height="32" rx="4" fill="#FFFFFF" stroke="#4A2107" stroke-width="2.5"/><rect x="44" y="27" width="5" height="15" rx="1" fill="#DC2626"/><rect x="39" y="32" width="15" height="5" rx="1" fill="#DC2626"/><rect x="42" y="45" width="9" height="9" fill="#60A5FA" stroke="#4A2107" stroke-width="1.8"/></svg>`,
      rolecard: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="8" y="14" width="28" height="38" rx="5" fill="#BAE6FD" stroke="#4A2107" stroke-width="2.8" transform="rotate(-10 22 33)"/><rect x="26" y="12" width="28" height="38" rx="5" fill="#FFF5D6" stroke="#4A2107" stroke-width="2.8" transform="rotate(8 40 31)"/><path d="M35 23C35 19.5 37.5 18 40.5 18C43.5 18 46 20 46 23C46 26 42 27 41 30" fill="none" stroke="#D94E2A" stroke-width="3.8" stroke-linecap="round"/><circle cx="41" cy="36" r="2.4" fill="#D94E2A"/></svg>`,
      mountain: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#BAE6FD" stroke="#4A2107" stroke-width="2.5"/><polygon points="8,54 28,16 48,54" fill="#22C55E" stroke="#4A2107" stroke-width="2.8" stroke-linejoin="round"/><polygon points="28,54 44,24 58,54" fill="#16A34A" stroke="#4A2107" stroke-width="2.8" stroke-linejoin="round"/><polygon points="22,28 28,16 34,28 28,25" fill="#FFFFFF"/></svg>`,
      hill: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#BAE6FD" stroke="#4A2107" stroke-width="2.5"/><path d="M4 54 Q22 20 42 54Z" fill="#4ADE80" stroke="#4A2107" stroke-width="2.5"/><path d="M24 54 Q44 26 60 54Z" fill="#22C55E" stroke="#4A2107" stroke-width="2.5"/><circle cx="48" cy="16" r="6" fill="#FFD54F" stroke="#4A2107" stroke-width="2"/></svg>`,
      valley: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#BAE6FD"/><path d="M4 20 L24 44 L40 44 L60 20 L60 48 Q60 60 48 60 L16 60 Q4 60 4 48Z" fill="#22C55E" stroke="#4A2107" stroke-width="2.2" stroke-linejoin="round"/><path d="M24 44 L40 44 L44 60 L20 60Z" fill="#86EFAC"/><path d="M30 44 Q32 52 33 59" fill="none" stroke="#38BDF8" stroke-width="4" stroke-linecap="round"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      lowland: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#BAE6FD"/><circle cx="48" cy="17" r="6" fill="#FFD54F" stroke="#4A2107" stroke-width="2"/><path d="M4 37 H60 V48 Q60 60 48 60 H16 Q4 60 4 48Z" fill="#4ADE80" stroke="#4A2107" stroke-width="2.2"/><line x1="12" y1="48" x2="52" y2="48" stroke="#16A34A" stroke-width="2.5" stroke-linecap="round"/><rect x="17" y="30" width="3" height="8" fill="#9B5218"/><circle cx="18.5" cy="27" r="6" fill="#16A34A" stroke="#4A2107" stroke-width="1.8"/><rect x="33" y="31" width="3" height="7" fill="#9B5218"/><circle cx="34.5" cy="28" r="5" fill="#22C55E" stroke="#4A2107" stroke-width="1.8"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      cape: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#0284C7"/><path d="M4 16 Q4 12 16 14 Q34 21 50 32 Q34 43 16 50 Q4 52 4 48Z" fill="#FDE68A" stroke="#4A2107" stroke-width="2.2"/><path d="M4 18 L17 19 Q30 24 43 32 Q30 40 17 45 L4 46Z" fill="#22C55E" stroke="#4A2107" stroke-width="2"/><path d="M44 18 Q50 15 55 18 M44 47 Q50 44 55 47" fill="none" stroke="#BAE6FD" stroke-width="2.5" stroke-linecap="round"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      beach: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#7DD3FC"/><path d="M4 34 H60 V48 Q60 60 48 60 H16 Q4 60 4 48Z" fill="#0284C7"/><path d="M4 44 Q32 34 60 46 V48 Q60 60 48 60 H16 Q4 60 4 48Z" fill="#FDE68A" stroke="#4A2107" stroke-width="2"/><circle cx="17" cy="17" r="6" fill="#FFD54F" stroke="#4A2107" stroke-width="2"/><path d="M46 49 Q43 34 48 22" fill="none" stroke="#9B5218" stroke-width="3.5" stroke-linecap="round"/><path d="M48 22 Q39 19 36 25 M48 22 Q45 13 52 14 M48 22 Q56 18 57 25" fill="none" stroke="#16A34A" stroke-width="3.2" stroke-linecap="round"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      water: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#38BDF8" stroke="#4A2107" stroke-width="2.5"/><path d="M10 26 Q20 18 32 26 T54 26" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/><path d="M10 39 Q20 31 32 39 T54 39" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/><path d="M10 50 Q20 43 32 50 T54 50" fill="none" stroke="#BAE6FD" stroke-width="3" stroke-linecap="round"/></svg>`,
      river: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#86EFAC"/><path d="M24 6 C14 18 48 26 38 40 C30 50 22 54 26 58" fill="none" stroke="#0284C7" stroke-width="13" stroke-linecap="round"/><path d="M24 6 C14 18 48 26 38 40 C30 50 22 54 26 58" fill="none" stroke="#7DD3FC" stroke-width="3.8" stroke-dasharray="6 6" stroke-linecap="round"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      lake: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#4ADE80" stroke="#4A2107" stroke-width="2.5"/><ellipse cx="32" cy="33" rx="20" ry="14" fill="#0284C7" stroke="#4A2107" stroke-width="2.4"/><path d="M20 31 Q26 28 32 31 T44 31" fill="none" stroke="#BAE6FD" stroke-width="2.5" stroke-linecap="round"/><path d="M24 38 Q30 35 38 38" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/></svg>`,
      swamp: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#D1FAE5"/><path d="M4 34 H60 V48 Q60 60 48 60 H16 Q4 60 4 48Z" fill="#0E7490" stroke="#4A2107" stroke-width="2"/><ellipse cx="24" cy="48" rx="9" ry="4" fill="#22C55E" stroke="#14532D" stroke-width="1.6"/><ellipse cx="44" cy="51" rx="7" ry="3.5" fill="#4ADE80" stroke="#14532D" stroke-width="1.6"/><path d="M16 40 L14 18 M20 40 L23 22 M46 40 L48 18 M50 40 L53 24" stroke="#15803D" stroke-width="2.8" stroke-linecap="round"/><rect x="12" y="15" width="4" height="9" rx="2" fill="#78350F"/><rect x="46" y="15" width="4" height="9" rx="2" fill="#78350F"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      sea: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#BAE6FD"/><path d="M4 25 H60 V48 Q60 60 48 60 H16 Q4 60 4 48Z" fill="#0369A1" stroke="#4A2107" stroke-width="2.2"/><path d="M9 35 Q16.5 29 24 35 T39 35 T55 35" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/><path d="M9 47 Q16.5 41 24 47 T39 47 T55 47" fill="none" stroke="#7DD3FC" stroke-width="3" stroke-linecap="round"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      bay: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#0284C7"/><path d="M16 4 H48 Q60 4 60 16 V19 C38 18 24 22 24 32 C24 42 38 46 60 45 V48 Q60 60 48 60 H16 Q4 60 4 48 V16 Q4 4 16 4Z" fill="#22C55E" stroke="#4A2107" stroke-width="2.2" stroke-linejoin="round"/><path d="M34 32 Q40 29 46 32 T56 32" fill="none" stroke="#BAE6FD" stroke-width="2.6" stroke-linecap="round"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      strait: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#0284C7"/><path d="M4 16 Q4 13 18 18 Q25 32 18 46 Q4 51 4 48Z" fill="#22C55E" stroke="#4A2107" stroke-width="2.2"/><path d="M60 16 Q60 13 46 18 Q39 32 46 46 Q60 51 60 48Z" fill="#16A34A" stroke="#4A2107" stroke-width="2.2"/><path d="M32 14 V50" fill="none" stroke="#BAE6FD" stroke-width="3.2" stroke-dasharray="6 6" stroke-linecap="round"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      hulu: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#BAE6FD"/><polygon points="8,58 32,12 56,58" fill="#22C55E" stroke="#4A2107" stroke-width="2.4" stroke-linejoin="round"/><path d="M32 22 C28 32 38 40 31 58" fill="none" stroke="#0284C7" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="22" r="4" fill="#38BDF8" stroke="#FFFFFF" stroke-width="1.5"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      estuary: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#0369A1"/><path d="M16 4 H26 Q25 27 14 38 H4 V16 Q4 4 16 4Z" fill="#22C55E" stroke="#4A2107" stroke-width="2.2"/><path d="M48 4 H38 Q39 27 50 38 H60 V16 Q60 4 48 4Z" fill="#16A34A" stroke="#4A2107" stroke-width="2.2"/><path d="M32 10 V36" stroke="#7DD3FC" stroke-width="4" stroke-linecap="round"/><path d="M12 49 Q22 44 32 49 T52 49" fill="none" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      bridge: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#BAE6FD"/><path d="M4 42 H60 V48 Q60 60 48 60 H16 Q4 60 4 48Z" fill="#38BDF8"/><path d="M8 40 H56" stroke="#75360C" stroke-width="5" stroke-linecap="round"/><path d="M14 40 Q32 18 50 40" fill="none" stroke="#B83B1A" stroke-width="4"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      dam: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#BAE6FD"/><rect x="4" y="20" width="56" height="16" fill="#0284C7"/><polygon points="8,30 56,30 51,54 13,54" fill="#CBD5E1" stroke="#4A2107" stroke-width="2.4" stroke-linejoin="round"/><rect x="22" y="30" width="8" height="22" fill="#38BDF8"/><rect x="34" y="30" width="8" height="22" fill="#38BDF8"/><path d="M16 54 Q32 48 48 54" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      road: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#86EFAC"/><polygon points="22,60 28,8 36,8 42,60" fill="#475569" stroke="#4A2107" stroke-width="2.4"/><line x1="32" y1="14" x2="32" y2="54" stroke="#FFD54F" stroke-width="3" stroke-dasharray="6 6"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      flyover: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#BAE6FD"/><path d="M4 47 H60 V48 Q60 60 48 60 H16 Q4 60 4 48Z" fill="#4ADE80"/><rect x="16" y="33" width="7" height="20" fill="#94A3B8" stroke="#4A2107" stroke-width="2"/><rect x="41" y="33" width="7" height="20" fill="#94A3B8" stroke="#4A2107" stroke-width="2"/><rect x="4" y="22" width="56" height="12" fill="#475569" stroke="#4A2107" stroke-width="2.4"/><line x1="10" y1="28" x2="54" y2="28" stroke="#FFD54F" stroke-width="2.8" stroke-dasharray="6 5"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      tunnel: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#BAE6FD"/><path d="M4 48 Q32 8 60 48 Q60 60 48 60 H16 Q4 60 4 48Z" fill="#22C55E" stroke="#4A2107" stroke-width="2.2"/><path d="M18 54 V39 A14 14 0 0 1 46 39 V54Z" fill="#CBD5E1" stroke="#4A2107" stroke-width="2.4"/><path d="M22 54 V40 A10 10 0 0 1 42 40 V54Z" fill="#1E293B"/><polygon points="24,60 28,44 36,44 40,60" fill="#475569"/><line x1="32" y1="47" x2="32" y2="57" stroke="#FFD54F" stroke-width="2.4" stroke-dasharray="3 3"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      park: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#DCFCE7" stroke="#4A2107" stroke-width="2.5"/><rect x="18" y="32" width="6" height="20" fill="#9B5218" stroke="#4A2107" stroke-width="2"/><circle cx="21" cy="22" r="12" fill="#22C55E" stroke="#4A2107" stroke-width="2.5"/><rect x="33" y="40" width="21" height="5" rx="2" fill="#C67A30" stroke="#4A2107" stroke-width="1.8"/><line x1="36" y1="45" x2="36" y2="52" stroke="#4A2107" stroke-width="2.2"/><line x1="51" y1="45" x2="51" y2="52" stroke="#4A2107" stroke-width="2.2"/><circle cx="44" cy="32" r="3" fill="#EF4444"/><circle cx="51" cy="34" r="2.6" fill="#FFD54F"/></svg>`,
      info: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><path d="M24 54 L32 22 L40 54" fill="none" stroke="#4A2107" stroke-width="3.2" stroke-linejoin="round"/><line x1="27" y1="42" x2="37" y2="42" stroke="#4A2107" stroke-width="2.8"/><line x1="29" y1="33" x2="35" y2="33" stroke="#4A2107" stroke-width="2.6"/><circle cx="32" cy="20" r="5" fill="#EF4444" stroke="#4A2107" stroke-width="2.4"/><path d="M21 14 A14 14 0 0 0 21 28 M43 14 A14 14 0 0 1 43 28" fill="none" stroke="#0284C7" stroke-width="3" stroke-linecap="round"/><path d="M14 9 A22 22 0 0 0 14 33 M50 9 A22 22 0 0 1 50 33" fill="none" stroke="#38BDF8" stroke-width="3" stroke-linecap="round"/></svg>`,
      market: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="10" y="28" width="44" height="26" fill="#FFF5D6" stroke="#4A2107" stroke-width="2.8"/><rect x="10" y="42" width="44" height="12" fill="#C67A30" stroke="#4A2107" stroke-width="2.4"/><polygon points="6,28 12,12 52,12 58,28" fill="#EF4444" stroke="#4A2107" stroke-width="2.8" stroke-linejoin="round"/><polygon points="18,28 21,12 31,12 30,28" fill="#FFFFFF"/><polygon points="40,28 41,12 50,12 53,28" fill="#FFFFFF"/><circle cx="21" cy="36" r="4" fill="#F59E0B" stroke="#4A2107" stroke-width="1.6"/><circle cx="32" cy="36" r="4" fill="#22C55E" stroke="#4A2107" stroke-width="1.6"/><circle cx="43" cy="36" r="4" fill="#EF4444" stroke="#4A2107" stroke-width="1.6"/></svg>`,
      neighborhood: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><polygon points="4,36 16,24 28,36" fill="#F59E0B" stroke="#4A2107" stroke-width="2.2" stroke-linejoin="round"/><rect x="7" y="36" width="18" height="18" fill="#FFF5D6" stroke="#4A2107" stroke-width="2.2"/><polygon points="36,36 48,24 60,36" fill="#22C55E" stroke="#4A2107" stroke-width="2.2" stroke-linejoin="round"/><rect x="39" y="36" width="18" height="18" fill="#FFF5D6" stroke="#4A2107" stroke-width="2.2"/><polygon points="18,30 32,14 46,30" fill="#D94E2A" stroke="#4A2107" stroke-width="2.6" stroke-linejoin="round"/><rect x="21" y="30" width="22" height="24" fill="#FFFDF5" stroke="#4A2107" stroke-width="2.6"/><rect x="28" y="42" width="8" height="12" fill="#9B5218" stroke="#4A2107" stroke-width="2"/></svg>`,
      leader: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><circle cx="32" cy="24" r="12" fill="#FDBA74" stroke="#4A2107" stroke-width="3"/><path d="M18 18 Q32 8 46 18Z" fill="#75360C" stroke="#4A2107" stroke-width="2.5"/><circle cx="28" cy="24" r="2" fill="#2B1A0E"/><circle cx="36" cy="24" r="2" fill="#2B1A0E"/><path d="M28 29 Q32 32 36 29" fill="none" stroke="#2B1A0E" stroke-width="2" stroke-linecap="round"/><path d="M14 54 C14 42 22 37 32 37 C42 37 50 42 50 54Z" fill="#1A5FB4" stroke="#4A2107" stroke-width="3"/></svg>`,
      leaderVillage: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><circle cx="32" cy="25" r="12" fill="#FDBA74" stroke="#4A2107" stroke-width="3"/><rect x="20" y="9" width="24" height="9" rx="3" fill="#1F2937" stroke="#4A2107" stroke-width="2.4"/><circle cx="28" cy="25" r="2" fill="#2B1A0E"/><circle cx="36" cy="25" r="2" fill="#2B1A0E"/><path d="M28 30 Q32 33 36 30" fill="none" stroke="#2B1A0E" stroke-width="2" stroke-linecap="round"/><path d="M14 55 C14 43 22 38 32 38 C42 38 50 43 50 55Z" fill="#C8A265" stroke="#4A2107" stroke-width="3"/><circle cx="39" cy="46" r="2.5" fill="#FFD54F" stroke="#4A2107" stroke-width="1.3"/></svg>`,
      leaderMayor: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><circle cx="32" cy="26" r="12" fill="#FDBA74" stroke="#4A2107" stroke-width="3"/><path d="M17 19 L22 9 H42 L47 19Z" fill="#1E293B" stroke="#4A2107" stroke-width="2.4" stroke-linejoin="round"/><rect x="20" y="16" width="24" height="3.5" fill="#FFD54F"/><circle cx="28" cy="26" r="2" fill="#2B1A0E"/><circle cx="36" cy="26" r="2" fill="#2B1A0E"/><path d="M28 31 Q32 34 36 31" fill="none" stroke="#2B1A0E" stroke-width="2" stroke-linecap="round"/><path d="M14 56 C14 44 22 39 32 39 C42 39 50 44 50 56Z" fill="#FFFFFF" stroke="#4A2107" stroke-width="3"/><circle cx="32" cy="46" r="3" fill="#FFD54F" stroke="#4A2107" stroke-width="1.5"/></svg>`,
      village: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#BAE6FD" stroke="#4A2107" stroke-width="2.5"/><path d="M4 42 Q32 30 60 42 L60 60 L4 60Z" fill="#4ADE80" stroke="#4A2107" stroke-width="2"/><polygon points="16,38 32,20 48,38" fill="#B83B1A" stroke="#4A2107" stroke-width="2.5"/><rect x="21" y="38" width="22" height="16" fill="#FFF5D6" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      sun: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><circle cx="32" cy="32" r="14" fill="#FFD54F" stroke="#4A2107" stroke-width="3"/><g stroke="#F59E0B" stroke-width="4" stroke-linecap="round"><line x1="32" y1="6" x2="32" y2="12"/><line x1="32" y1="52" x2="32" y2="58"/><line x1="6" y1="32" x2="12" y2="32"/><line x1="52" y1="32" x2="58" y2="32"/><line x1="14" y1="14" x2="18" y2="18"/><line x1="46" y1="46" x2="50" y2="50"/><line x1="50" y1="14" x2="46" y2="18"/><line x1="18" y1="46" x2="14" y2="50"/></g></svg>`,
      sunrise: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#FEF08A"/><path d="M18 42 A14 14 0 0 1 46 42Z" fill="#FACC15" stroke="#4A2107" stroke-width="2.4"/><g stroke="#F59E0B" stroke-width="3" stroke-linecap="round"><line x1="32" y1="12" x2="32" y2="21"/><line x1="15" y1="22" x2="21" y2="27"/><line x1="49" y1="22" x2="43" y2="27"/></g><path d="M4 42 Q32 35 60 42 V48 Q60 60 48 60 H16 Q4 60 4 48Z" fill="#4ADE80" stroke="#4A2107" stroke-width="2"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      sunset: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#FDBA74"/><path d="M18 42 A14 14 0 0 1 46 42Z" fill="#EA580C" stroke="#4A2107" stroke-width="2.4"/><path d="M4 42 H60 V48 Q60 60 48 60 H16 Q4 60 4 48Z" fill="#0369A1" stroke="#4A2107" stroke-width="2"/><line x1="20" y1="49" x2="44" y2="49" stroke="#FDBA74" stroke-width="3" stroke-linecap="round"/><line x1="25" y1="54" x2="39" y2="54" stroke="#FDE68A" stroke-width="2.5" stroke-linecap="round"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      mosque: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><path d="M16 32 C16 18 32 10 32 10 C32 10 48 18 48 32Z" fill="#16A34A" stroke="#4A2107" stroke-width="2.8"/><circle cx="32" cy="7" r="3" fill="#FFD54F" stroke="#4A2107" stroke-width="1.6"/><rect x="12" y="32" width="40" height="24" fill="#FFFDF5" stroke="#4A2107" stroke-width="2.8"/><path d="M26 56 V44 A6 6 0 0 1 38 44 V56Z" fill="#15803D" stroke="#4A2107" stroke-width="2.2"/></svg>`,
      paddy: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#BAE6FD"/><path d="M4 30 Q32 22 60 30 V48 Q60 60 48 60 H16 Q4 60 4 48Z" fill="#84CC16" stroke="#4A2107" stroke-width="2"/><path d="M4 40 Q32 32 60 40 V48 Q60 60 48 60 H16 Q4 60 4 48Z" fill="#EAB308" stroke="#4A2107" stroke-width="2"/><path d="M4 50 Q32 43 60 50 Q60 60 48 60 H16 Q4 60 4 50Z" fill="#65A30D" stroke="#4A2107" stroke-width="2"/><rect x="4" y="4" width="56" height="56" rx="12" fill="none" stroke="#4A2107" stroke-width="2.5"/></svg>`,
      field: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="8" width="56" height="48" rx="8" fill="#16A34A" stroke="#4A2107" stroke-width="2.8"/><rect x="10" y="14" width="44" height="36" fill="none" stroke="#FFFFFF" stroke-width="2.5"/><line x1="32" y1="14" x2="32" y2="50" stroke="#FFFFFF" stroke-width="2.5"/><circle cx="32" cy="32" r="7" fill="none" stroke="#FFFFFF" stroke-width="2.5"/></svg>`,
      busstop: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="8" y="14" width="38" height="9" rx="3" fill="#2563EB" stroke="#4A2107" stroke-width="2.6"/><line x1="14" y1="23" x2="14" y2="54" stroke="#4A2107" stroke-width="3.2"/><line x1="40" y1="23" x2="40" y2="54" stroke="#4A2107" stroke-width="3.2"/><rect x="16" y="40" width="22" height="6" rx="2" fill="#C67A30" stroke="#4A2107" stroke-width="2"/><line x1="52" y1="24" x2="52" y2="54" stroke="#4A2107" stroke-width="2.8"/><circle cx="52" cy="20" r="6" fill="#FFD54F" stroke="#4A2107" stroke-width="2.2"/></svg>`,
      post: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><polygon points="8,28 32,12 56,28" fill="#9B5218" stroke="#4A2107" stroke-width="2.8" stroke-linejoin="round"/><line x1="16" y1="28" x2="16" y2="54" stroke="#4A2107" stroke-width="3.2"/><line x1="48" y1="28" x2="48" y2="54" stroke="#4A2107" stroke-width="3.2"/><rect x="12" y="42" width="40" height="8" rx="2" fill="#FDE68A" stroke="#4A2107" stroke-width="2.4"/><rect x="29" y="29" width="6" height="10" rx="2" fill="#C67A30" stroke="#4A2107" stroke-width="1.8"/></svg>`,
      garden: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#DCFCE7" stroke="#4A2107" stroke-width="2.5"/><rect x="10" y="34" width="44" height="8" rx="4" fill="#9B5218" stroke="#4A2107" stroke-width="2"/><rect x="10" y="47" width="44" height="8" rx="4" fill="#9B5218" stroke="#4A2107" stroke-width="2"/><circle cx="19" cy="28" r="6" fill="#22C55E" stroke="#4A2107" stroke-width="2"/><circle cx="32" cy="26" r="6" fill="#16A34A" stroke="#4A2107" stroke-width="2"/><circle cx="45" cy="28" r="6" fill="#22C55E" stroke="#4A2107" stroke-width="2"/><circle cx="24" cy="43" r="4" fill="#EF4444"/><circle cx="40" cy="43" r="4" fill="#F59E0B"/></svg>`,
      clinic: `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><rect x="8" y="12" width="48" height="44" rx="8" fill="#FFFFFF" stroke="#4A2107" stroke-width="3"/><rect x="27" y="20" width="10" height="28" rx="2" fill="#DC2626"/><rect x="18" y="29" width="28" height="10" rx="2" fill="#DC2626"/></svg>`
    };
    return arts[name] || arts.compass;
  }

  function renderHud(showBack = true, backTarget = "menu", backLabel = "KEMBALI") {
    const soundIcon = state.soundEnabled
      ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.2a9.5 9.5 0 0 1 0 13.6"/></svg>`
      : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`;

    return `
      <header class="hud-bar">
        <div class="hud-group">
          ${
            state.route !== "cover"
              ? `<a href="#cover" class="wood-circle-btn wood-circle-btn--icon" data-nav="cover" aria-label="Ke Halaman Cover">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M12 3L2 11h3v9h5v-6h4v6h5v-9h3L12 3z"/></svg>
                </a>`
              : ""
          }
          <button type="button" class="wood-circle-btn" id="sound-toggle" aria-pressed="${state.soundEnabled}" aria-label="${state.soundEnabled ? "Matikan efek suara" : "Aktifkan efek suara"}">
            ${soundIcon}
            <span>${state.soundEnabled ? "Suara" : "Mati"}</span>
          </button>
          <button type="button" class="wood-circle-btn" id="bgm-toggle" aria-pressed="${state.bgmEnabled}" aria-label="${state.bgmEnabled ? "Matikan musik latar" : "Putar musik latar"}">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>
            <span>${state.bgmEnabled ? "Musik On" : "Musik"}</span>
          </button>
          <button type="button" class="wood-circle-btn wood-circle-btn--speaking" id="read-toggle" aria-pressed="${state.isSpeaking}" aria-label="${state.isSpeaking ? "Hentikan narasi suara" : "Bacakan halaman ini"}">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              ${
                state.isSpeaking
                  ? `<rect x="6" y="6" width="12" height="12" rx="2"/>`
                  : `<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/>`
              }
            </svg>
            <span>${state.isSpeaking ? "Stop" : "Bacakan"}</span>
          </button>
          <button type="button" class="wood-circle-btn" id="menu-toggle" aria-expanded="false" aria-controls="mobile-drawer">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            <span>Menu</span>
          </button>
        </div>

        <div class="hud-group">
          ${
            state.route === "cover"
              ? `<a href="#profil" class="btn btn-parchment btn-small" data-nav="profil">Profil Kita (PGMI 7A)</a>`
              : showBack
              ? `<a href="#${backTarget}" class="wood-circle-btn" data-nav="${backTarget}">
                  <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="M13 4L7 10L13 16" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
                  <span>${escapeHtml(backLabel)}</span>
                </a>`
              : ""
          }
        </div>
      </header>
      ${state.audioNotice ? `<p class="audio-notice" role="status">${escapeHtml(state.audioNotice)}</p>` : ""}
    `;
  }

  function renderHeaderSign(title, subtitle, ribbonText = "") {
    return `
      <div class="bolang-header-sign">
        <div class="bolang-wood-plank">
          <div>
            <h1>${escapeHtml(title)}</h1>
            ${subtitle ? `<p class="bolang-plank-sub">${escapeHtml(subtitle)}</p>` : ""}
          </div>
        </div>
        ${ribbonText ? `<span class="bolang-ribbon-pill">${escapeHtml(ribbonText)}</span>` : ""}
      </div>
    `;
  }

  function getRouteFromHash() {
    const clean = window.location.hash.replace(/^#/, "").trim().toLowerCase();
    if (clean === "beranda" || clean === "") return "cover";
    return VALID_ROUTES.includes(clean) ? clean : "cover";
  }

  function navigateTo(route, focusMain = true) {
    const normalized = route === "beranda" ? "cover" : route;
    const target = VALID_ROUTES.includes(normalized) ? normalized : "cover";
    stopNarration(false);
    state.audioNotice = "";
    state.route = target;
    if (window.location.hash !== `#${target}`) window.location.hash = target;
    if (target === "bab5") markProgress("bab5");
    if (target === "bab6") markProgress("bab6");
    document.body.className = `scene-${target}`;
    syncActiveNav(target);
    closeDrawer();
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: "auto" });
    if (focusMain) {
      const mainEl = document.getElementById("konten-utama");
      if (mainEl) mainEl.focus({ preventScroll: true });
    }
  }

  function syncActiveNav(route) {
    document.querySelectorAll("[data-nav]").forEach((el) => {
      const active = el.getAttribute("data-nav") === route;
      el.classList.toggle("is-active", active);
      if (active) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
  }

  function openDrawer(triggerEl) {
    const drawer = document.getElementById("mobile-drawer");
    const backdrop = document.getElementById("drawer-backdrop");
    if (!drawer || !backdrop) return;
    lastDrawerTrigger = triggerEl || document.getElementById("menu-toggle");
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    backdrop.hidden = false;
    if (lastDrawerTrigger) lastDrawerTrigger.setAttribute("aria-expanded", "true");
    const closeBtn = document.getElementById("drawer-close");
    if (closeBtn) closeBtn.focus();
  }

  function closeDrawer(restoreFocus = false) {
    const drawer = document.getElementById("mobile-drawer");
    const backdrop = document.getElementById("drawer-backdrop");
    if (!drawer || !backdrop || !drawer.classList.contains("is-open")) return;
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    backdrop.hidden = true;
    const toggle = document.getElementById("menu-toggle");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
    if (restoreFocus && lastDrawerTrigger && document.contains(lastDrawerTrigger)) lastDrawerTrigger.focus();
  }

  function renderCurrentView() {
    const root = document.getElementById("view-root");
    if (!root) return;
    switch (state.route) {
      case "menu": root.innerHTML = renderMenuView(); break;
      case "cp": root.innerHTML = renderCpView(); bindCpEvents(); break;
      case "tp": root.innerHTML = renderTpView(); bindTpEvents(); break;
      case "bab5": root.innerHTML = renderBab5View(); bindBab5Events(); break;
      case "bab6": root.innerHTML = renderBab6View(); bindBab6Events(); break;
      case "kuis": root.innerHTML = renderQuizView(); bindQuizEvents(); break;
      case "diskusi": root.innerHTML = renderDiscussionView(); bindDiscussionEvents(); break;
      case "games": root.innerHTML = renderGamesView(); bindGamesEvents(); break;
      case "profil": root.innerHTML = renderProfileView(); bindProfileEvents(); break;
      default: root.innerHTML = renderCoverView(); break;
    }
    bindHudControls();
    syncActiveNav(state.route);
    updateProgressIndicators();
  }

  function bindHudControls() {
    const soundBtn = document.getElementById("sound-toggle");
    if (soundBtn) {
      soundBtn.addEventListener("click", () => {
        state.soundEnabled = !state.soundEnabled;
        safeSetStorage(STORAGE_KEYS.sound, state.soundEnabled);
        if (state.soundEnabled) playTone("nav");
        renderCurrentView();
      });
    }
    const bgmBtn = document.getElementById("bgm-toggle");
    if (bgmBtn) {
      bgmBtn.addEventListener("click", () => {
        state.bgmEnabled = !state.bgmEnabled;
        safeSetStorage(STORAGE_KEYS.bgm, state.bgmEnabled);
        if (state.bgmEnabled) startBgm();
        else stopBgm();
        renderCurrentView();
      });
    }
    const readBtn = document.getElementById("read-toggle");
    if (readBtn) readBtn.addEventListener("click", toggleNarration);
    const menuToggle = document.getElementById("menu-toggle");
    if (menuToggle) {
      menuToggle.addEventListener("click", () => {
        playTone("nav");
        openDrawer(menuToggle);
      });
    }
  }

  // 0. COVER
  function renderCoverView() {
    const s = getProgressSummary();
    return `
      ${renderHud(false)}
      ${renderHeaderSign("BOLANG PETUALANG", "Jelajahi Indonesia, Tingkatkan Pengetahuanmu!", "IPAS Kelas III SD/MI | Semester 2")}

      <section class="cover-trio" aria-label="Halaman pembuka Bolang Petualang">
        <figure class="mascot-card">
          <img src="assets/bolang-chibi-boy.svg" alt="Karakter Bolang laki-laki siap berpetualang dengan kompas">
        </figure>

        <div class="wood-board">
          <div class="parchment-inner cover-map-center">
            <img src="assets/peta-nusantara.svg" class="cover-map-img" alt="Gulungan peta kepulauan Indonesia dengan penanda lokasi petualangan">
            <a href="#menu" class="btn btn-start" data-nav="menu">MULAI PETUALANGAN</a>
            <div class="progress-pill" aria-label="Kemajuan petualanganmu">
              <div class="progress-pill-head">
                <span>Misi Selesai</span>
                <span>${s.done} dari ${s.total} (${s.pct}%)</span>
              </div>
              <div class="progress-track" role="progressbar" aria-valuenow="${s.pct}" aria-valuemin="0" aria-valuemax="100">
                <div class="progress-fill" style="width: ${s.pct}%"></div>
              </div>
            </div>
          </div>
        </div>

        <figure class="mascot-card">
          <img src="assets/bolang-chibi-girl.svg" alt="Karakter sahabat Bolang perempuan membawa peta gulung">
        </figure>
      </section>
    `;
  }

  // 1. MENU UTAMA (PETA PETUALANGAN)
  function renderMenuView() {
    const tiles = [
      { id: "cp", title: "Capaian Pembelajaran", badge: "Pos 1", art: "target" },
      { id: "tp", title: "TP Tiap Bab", badge: "Pos 2", art: "book" },
      { id: "bab5", title: "Bab 5: Lingkungan Sekitarku", badge: "Pos 3", art: "map" },
      { id: "bab6", title: "Bab 6: Bagian dari Masyarakat", badge: "Pos 4", art: "civic" },
      { id: "kuis", title: "Kuis Evaluasi", badge: "Pos 5", art: "quiz" },
      { id: "diskusi", title: "Ruang Diskusi", badge: "Pos 6", art: "chat" },
      { id: "games", title: "Games Seru", badge: "Pos 7", art: "game" },
      { id: "profil", title: "Profil Kita", badge: "Pos 8", art: "group" }
    ];

    return `
      ${renderHud(true, "cover", "COVER")}
      ${renderHeaderSign("PETA PETUALANGAN BOLANG", "Pilih pos yang ingin kamu jelajahi!")}

      <div class="buddy-strip">
        <img src="assets/bolang-chibi-boy.svg" alt="Bolang">
        <p><strong>Halo teman!</strong> Pilih salah satu papan pos di bawah. Kamu juga bisa tekan tombol <strong>Bacakan</strong> di atas agar Bolang membacakan materinya.</p>
      </div>

      <section class="menu-stage-grid" aria-label="Menu utama 8 pos belajar">
        ${tiles
          .map(
            (t) => `
              <a href="#${t.id}" class="wood-menu-tile" data-nav="${t.id}">
                <div class="wood-menu-face">
                  <span class="wood-menu-badge">${t.badge}</span>
                  ${cartoonArt(t.art, 64)}
                  <span class="wood-menu-title">${escapeHtml(t.title)}</span>
                </div>
              </a>
            `
          )
          .join("")}
      </section>
    `;
  }

  // 2. CP (Visual Ringkas untuk Kelas 3 + Opsional Lengkap untuk Guru)
  function renderCpView() {
    return `
      ${renderHud(true, "menu", "MENU")}
      ${renderHeaderSign("CAPAIAN PEMBELAJARAN", "", "Kelas III SD/MI | IPAS Fase B")}

      <div class="wood-board">
        <div class="parchment-inner">
          <div class="buddy-strip">
            <img src="assets/bolang-chibi-girl.svg" alt="Sahabat Bolang">
            <p><strong>Target Belajar Kita:</strong> Mengenal lingkungan sekitar lewat denah &amp; bentang alam, serta mengenal pemimpin di masyarakat!</p>
          </div>

          <div class="tp-visual-grid tp-visual-grid--2" style="margin-bottom: 16px;">
            <div class="visual-card">
              <span class="tp-num-pill">Fokus Bab 5</span>
              ${cartoonArt("map", 68)}
              <h3>Denah, Peta &amp; Bentang Alam</h3>
              <p>Mengenal letak kota/kabupaten lewat peta serta ragam bentang alam sekitar.</p>
            </div>
            <div class="visual-card">
              <span class="tp-num-pill">Fokus Bab 6</span>
              ${cartoonArt("civic", 68)}
              <h3>Masyarakat &amp; Pemimpin</h3>
              <p>Memahami peran, tugas, tanggung jawab, dan interaksi di lingkungan tempat tinggal.</p>
            </div>
          </div>

          <h2 style="text-align:center; margin-top: 8px;">6 Langkah Keterampilan Mengamati</h2>
          <div class="process-icon-strip">
            ${DATA.cp.keterampilan
              .map(
                (step, i) => `
                  <div class="process-chip">
                    <span class="process-num">${i + 1}</span>
                    <strong>${escapeHtml(step.title)}</strong>
                  </div>
                `
              )
              .join("")}
          </div>

          <div class="slide-footer-nav">
            <button type="button" class="btn btn-parchment btn-small" id="cp-toggle-full" aria-expanded="${state.cpShowFull}">
              ${state.cpShowFull ? "Sembunyikan Daftar Lengkap (Guru)" : "Lihat Daftar CP Lengkap (Guru)"}
            </button>
            <a href="#tp" class="btn btn-green" data-nav="tp">Lanjut ke TP Tiap Bab</a>
          </div>

          ${
            state.cpShowFull
              ? `
                <div class="info-box" style="margin-top: 14px;">
                  <h4>Acuan Resmi BSKAP No. 032/H/KR/2024</h4>
                  <p style="font-size:0.88rem;">${escapeHtml(DATA.cp.ringkasan)}</p>
                  <ul style="margin:6px 0 0; padding-left:20px; font-size:0.88rem;">
                    ${DATA.cp.pemahaman.map((p) => `<li style="margin-bottom:4px;">${escapeHtml(p.text)}</li>`).join("")}
                  </ul>
                </div>
              `
              : ""
          }
        </div>
      </div>
    `;
  }

  function bindCpEvents() {
    const btn = document.getElementById("cp-toggle-full");
    if (btn) {
      btn.addEventListener("click", () => {
        playTone("step");
        state.cpShowFull = !state.cpShowFull;
        renderCurrentView();
      });
    }
  }

  // 3. TP TIAP BAB (Kartu Visual Pendek + Poster Referensi + Detail Guru Opsional)
  function renderTpView() {
    const bab5Cards = [
      { no: "TP 1", art: "compass", text: "Menyebutkan empat arah mata angin (Utara, Selatan, Timur, Barat)." },
      { no: "TP 2", art: "floorplan", text: "Menunjukkan posisi benda atau ruangan pada denah." },
      { no: "TP 3", art: "denahMap", text: "Menjelaskan fungsi denah dan peta dengan bahasamu sendiri." },
      { no: "TP 4", art: "map", text: "Mengenali simbol dan informasi sederhana pada peta." },
      { no: "TP 5", art: "drawmap", text: "Membuat denah sederhana rumah atau ruang kelas." }
    ];
    const bab6Cards = [
      { no: "TP 1", art: "hierarchy", text: "Mengurutkan tingkatan wilayah dari desa/kelurahan hingga kabupaten/kota." },
      { no: "TP 2", art: "leaders", text: "Menjelaskan peran Kepala Desa/Lurah, Camat, dan Bupati/Wali Kota." },
      { no: "TP 3", art: "services", text: "Menghubungkan kantor desa, puskesmas, jalan, dan sekolah dengan kebutuhan warga." },
      { no: "TP 4", art: "rolecard", text: "Menentukan pemimpin atau kantor yang tepat untuk membantu warga." }
    ];
    const activeCards = state.tpTab === "bab5" ? bab5Cards : bab6Cards;
    const activeData = state.tpTab === "bab5" ? DATA.tp.bab5 : DATA.tp.bab6;

    return `
      ${renderHud(true, "menu", "MENU")}
      ${renderHeaderSign("TUJUAN PEMBELAJARAN", state.tpTab === "bab5" ? "Bab 5: Denah dan Peta" : "Bab 6: Pemerintahan Daerah")}

      <div class="slide-dots" role="tablist" aria-label="Pilih bab tujuan pembelajaran">
        <button type="button" role="tab" aria-selected="${state.tpTab === "bab5"}" class="slide-dot-btn ${state.tpTab === "bab5" ? "is-active" : ""}" data-tp-tab="bab5">Bab 5: Denah &amp; Peta (5 TP)</button>
        <button type="button" role="tab" aria-selected="${state.tpTab === "bab6"}" class="slide-dot-btn ${state.tpTab === "bab6" ? "is-active" : ""}" data-tp-tab="bab6">Bab 6: Pemerintahan Daerah (4 TP)</button>
      </div>

      <div class="wood-board">
        <div class="parchment-inner">
          <div class="tp-visual-grid ${state.tpTab === "bab6" ? "tp-visual-grid--2" : ""}">
            ${activeCards
              .map(
                (c) => `
                  <article class="visual-card">
                    <span class="tp-num-pill">${c.no}</span>
                    ${cartoonArt(c.art, 64)}
                    <p style="font-weight: 600; color: var(--ink-primary);">${escapeHtml(c.text)}</p>
                  </article>
                `
              )
              .join("")}
          </div>

          <div class="slide-footer-nav">
            <button type="button" class="btn btn-parchment btn-small" id="tp-toggle-detail" aria-expanded="${state.tpShowDetail}">
              ${state.tpShowDetail ? "Tutup Tabel Guru" : "Tabel ABCD & Indikator (Guru)"}
            </button>
            <a href="#${state.tpTab}" class="btn btn-green" data-nav="${state.tpTab}">Buka Materi ${state.tpTab === "bab5" ? "Bab 5" : "Bab 6"}</a>
          </div>

          ${
            state.tpShowDetail
              ? `
                <div class="table-scroll">
                  <table class="data-table">
                    <thead><tr><th>Kode</th><th>Rumusan ABCD</th><th>Level</th></tr></thead>
                    <tbody>
                      ${activeData.tpKhusus.map((r) => `<tr><td><strong>${escapeHtml(r.no)}</strong></td><td>${escapeHtml(r.rumusan)}</td><td>${escapeHtml(r.level)}</td></tr>`).join("")}
                    </tbody>
                  </table>
                </div>
                <div class="table-scroll">
                  <table class="data-table">
                    <thead><tr><th>Tujuan</th><th>Indikator</th><th>Penilaian</th></tr></thead>
                    <tbody>
                      ${activeData.indikator.map((r) => `<tr><td><strong>${escapeHtml(r.kode)}</strong></td><td>${escapeHtml(r.indikator)}</td><td>${escapeHtml(r.penilaian)}</td></tr>`).join("")}
                    </tbody>
                  </table>
                </div>
              `
              : ""
          }
        </div>
      </div>
    `;
  }

  function bindTpEvents() {
    document.querySelectorAll("[data-tp-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopNarration(false);
        playTone("nav");
        state.tpTab = btn.getAttribute("data-tp-tab");
        renderCurrentView();
      });
    });
    const dBtn = document.getElementById("tp-toggle-detail");
    if (dBtn) dBtn.addEventListener("click", () => { playTone("step"); state.tpShowDetail = !state.tpShowDetail; renderCurrentView(); });
  }

  // 4. MATERI BAB 5 (5 Kartu Visual Interaktif, Ringkas & Ramah Anak!)
  function renderBab5View() {
    const slides = ["1. Denah Rumah", "2. Arah & Kompas", "3. Kenampakan Alam", "4. Buatan & Simbol", "5. Tebak Cepat"];
    let content = "";

    if (state.bab5Slide === 0) {
      const room = DATA.bab5.rooms.find((r) => r.id === state.bab5Room) || DATA.bab5.rooms[0];
      content = `
        <div class="buddy-strip">
          <img src="assets/bolang-chibi-boy.svg" alt="Bolang">
          <p><strong>Denah</strong> adalah gambar letak tempat dalam ukuran kecil. Coba klik ruangan pada denah di bawah!</p>
        </div>

        <div class="pic-grid" style="margin-bottom: 14px;">
          <div class="pic-card">${cartoonArt("titleSign", 48)}<h4>1. Judul Denah</h4><p>Nama tempat yang digambar.</p></div>
          <div class="pic-card">${cartoonArt("floorplan", 48)}<h4>2. Nama Ruangan</h4><p>Keterangan letak ruang &amp; benda.</p></div>
          <div class="pic-card">${cartoonArt("compass", 48)}<h4>3. Arah Mata Angin</h4><p>Tanda Utara, Selatan, Barat, Timur.</p></div>
        </div>

        <div class="lab-grid">
          <svg viewBox="0 0 460 340" class="floorplan-svg" role="img" aria-label="Denah rumah interaktif bergambar benda tampak atas pada 8 ruangan">
            <rect width="460" height="340" fill="#FFFDF5"/>
            <text x="20" y="27" font-family="Fredoka, sans-serif" font-size="15" font-weight="700" fill="#2B1A0E">DENAH RUMAH KELUARGA</text>
            <g transform="translate(422, 24)">
              <circle cx="0" cy="0" r="17" fill="#FFD54F" stroke="#4A2107" stroke-width="2.2"/>
              <polygon points="0,-12 4.5,2 0,-1 -4.5,2" fill="#B83B1A"/>
              <text x="0" y="13" text-anchor="middle" font-family="Poppins, sans-serif" font-size="9.5" font-weight="700" fill="#2B1A0E">U</text>
            </g>

            <!-- Kamar Anak: tempat tidur biru, bantal, meja belajar & kursi -->
            <rect x="20" y="46" width="134" height="96" rx="10" fill="#DCFCE7" stroke="#1F7A2E" stroke-width="2.2" class="room-shape ${state.bab5Room === "kamar2" ? "is-selected" : ""}" data-room="kamar2"/>
            <g pointer-events="none">
              <rect x="30" y="56" width="44" height="58" rx="6" fill="#60A5FA" stroke="#4A2107" stroke-width="1.8"/>
              <rect x="35" y="60" width="34" height="14" rx="4" fill="#FFFFFF" stroke="#4A2107" stroke-width="1.4"/>
              <rect x="30" y="80" width="44" height="34" rx="4" fill="#3B82F6"/>
              <rect x="92" y="56" width="52" height="22" rx="4" fill="#D99B52" stroke="#4A2107" stroke-width="1.6"/>
              <rect x="102" y="61" width="16" height="11" rx="2" fill="#FFFFFF" stroke="#4A2107" stroke-width="1"/>
              <circle cx="118" cy="89" r="9" fill="#F59E0B" stroke="#4A2107" stroke-width="1.6"/>
              <text x="87" y="133" text-anchor="middle" font-family="Poppins, sans-serif" font-size="10.5" font-weight="700" fill="#166534">Kamar Anak</text>
            </g>

            <!-- Dapur & Makan: kompor 2 tungku, wastafel, meja makan + 4 kursi -->
            <rect x="160" y="46" width="168" height="96" rx="10" fill="#FCECE6" stroke="#B83B1A" stroke-width="2.2" class="room-shape ${state.bab5Room === "dapur" ? "is-selected" : ""}" data-room="dapur"/>
            <g pointer-events="none">
              <rect x="170" y="54" width="148" height="22" rx="4" fill="#E5C08D" stroke="#4A2107" stroke-width="1.6"/>
              <rect x="180" y="57" width="38" height="16" rx="3" fill="#475569" stroke="#1E293B" stroke-width="1.2"/>
              <circle cx="191" cy="65" r="4.5" fill="#F97316" stroke="#FFFFFF" stroke-width="1"/>
              <circle cx="207" cy="65" r="4.5" fill="#F97316" stroke="#FFFFFF" stroke-width="1"/>
              <rect x="276" y="57" width="32" height="16" rx="3" fill="#BAE6FD" stroke="#1A5FB4" stroke-width="1.2"/>
              <rect x="208" y="88" width="66" height="26" rx="6" fill="#C67A30" stroke="#4A2107" stroke-width="1.8"/>
              <circle cx="226" cy="83" r="5" fill="#FFD54F" stroke="#4A2107" stroke-width="1.3"/>
              <circle cx="256" cy="83" r="5" fill="#FFD54F" stroke="#4A2107" stroke-width="1.3"/>
              <circle cx="226" cy="119" r="5" fill="#FFD54F" stroke="#4A2107" stroke-width="1.3"/>
              <circle cx="256" cy="119" r="5" fill="#FFD54F" stroke="#4A2107" stroke-width="1.3"/>
              <text x="244" y="135" text-anchor="middle" font-family="Poppins, sans-serif" font-size="10.5" font-weight="700" fill="#8E2B11">Dapur &amp; Makan</text>
            </g>

            <!-- Kamar Mandi: bak mandi air biru & kloset -->
            <rect x="334" y="46" width="106" height="96" rx="10" fill="#DCF2FC" stroke="#1A5FB4" stroke-width="2.2" class="room-shape ${state.bab5Room === "mandi" ? "is-selected" : ""}" data-room="mandi"/>
            <g pointer-events="none">
              <rect x="346" y="56" width="44" height="54" rx="8" fill="#38BDF8" stroke="#1A5FB4" stroke-width="2"/>
              <rect x="352" y="62" width="32" height="42" rx="5" fill="#7DD3FC"/>
              <path d="M358 76 Q368 70 378 76 M358 88 Q368 82 378 88" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
              <rect x="402" y="58" width="26" height="14" rx="3" fill="#FFFFFF" stroke="#4A2107" stroke-width="1.6"/>
              <ellipse cx="415" cy="84" rx="11" ry="14" fill="#FFFFFF" stroke="#4A2107" stroke-width="1.6"/>
              <text x="387" y="133" text-anchor="middle" font-family="Poppins, sans-serif" font-size="10.5" font-weight="700" fill="#124382">K. Mandi</text>
            </g>

            <!-- Kamar Utama: ranjang besar 2 bantal + lemari -->
            <rect x="20" y="148" width="134" height="114" rx="10" fill="#DCFCE7" stroke="#1F7A2E" stroke-width="2.2" class="room-shape ${state.bab5Room === "kamar1" ? "is-selected" : ""}" data-room="kamar1"/>
            <g pointer-events="none">
              <rect x="30" y="158" width="76" height="68" rx="8" fill="#F59E0B" stroke="#4A2107" stroke-width="1.8"/>
              <rect x="36" y="163" width="28" height="15" rx="4" fill="#FFFFFF" stroke="#4A2107" stroke-width="1.4"/>
              <rect x="70" y="163" width="28" height="15" rx="4" fill="#FFFFFF" stroke="#4A2107" stroke-width="1.4"/>
              <rect x="30" y="185" width="76" height="41" rx="5" fill="#D97706"/>
              <rect x="116" y="158" width="28" height="62" rx="4" fill="#9B5218" stroke="#4A2107" stroke-width="1.8"/>
              <line x1="130" y1="158" x2="130" y2="220" stroke="#4A2107" stroke-width="1.4"/>
              <text x="87" y="252" text-anchor="middle" font-family="Poppins, sans-serif" font-size="10.5" font-weight="700" fill="#166534">Kamar Utama</text>
            </g>

            <!-- Ruang Keluarga: karpet, sofa & TV -->
            <rect x="160" y="148" width="168" height="54" rx="10" fill="#FFF5D6" stroke="#8A5A2B" stroke-width="2.2" class="room-shape ${state.bab5Room === "keluarga" ? "is-selected" : ""}" data-room="keluarga"/>
            <g pointer-events="none">
              <rect x="172" y="156" width="54" height="24" rx="6" fill="#34D399" stroke="#4A2107" stroke-width="1.5"/>
              <rect x="234" y="158" width="52" height="18" rx="5" fill="#FDBA74" stroke="#4A2107" stroke-width="1.5"/>
              <rect x="294" y="156" width="24" height="22" rx="3" fill="#334155" stroke="#4A2107" stroke-width="1.5"/>
              <rect x="297" y="159" width="18" height="14" rx="1" fill="#38BDF8"/>
              <text x="244" y="196" text-anchor="middle" font-family="Poppins, sans-serif" font-size="10.5" font-weight="700" fill="#5C3D24">Ruang Keluarga</text>
            </g>

            <!-- Ruang Tamu: sofa, meja tamu & cangkir -->
            <rect x="160" y="208" width="168" height="54" rx="10" fill="#FFFFFF" stroke="#8A5A2B" stroke-width="2.2" class="room-shape ${state.bab5Room === "tamu" ? "is-selected" : ""}" data-room="tamu"/>
            <g pointer-events="none">
              <rect x="172" y="216" width="56" height="18" rx="5" fill="#FB923C" stroke="#4A2107" stroke-width="1.5"/>
              <rect x="236" y="217" width="38" height="18" rx="4" fill="#D99B52" stroke="#4A2107" stroke-width="1.5"/>
              <circle cx="255" cy="226" r="4" fill="#FFFFFF" stroke="#4A2107" stroke-width="1.1"/>
              <rect x="282" y="216" width="36" height="18" rx="5" fill="#FB923C" stroke="#4A2107" stroke-width="1.5"/>
              <text x="244" y="255" text-anchor="middle" font-family="Poppins, sans-serif" font-size="10.5" font-weight="700" fill="#2B1A0E">Ruang Tamu</text>
            </g>

            <!-- Garasi: mobil merah tampak atas -->
            <rect x="334" y="148" width="106" height="174" rx="10" fill="#F3E5C2" stroke="#8A5A2B" stroke-width="2.2" class="room-shape ${state.bab5Room === "garasi" ? "is-selected" : ""}" data-room="garasi"/>
            <g pointer-events="none">
              <rect x="358" y="170" width="58" height="106" rx="16" fill="#EF4444" stroke="#4A2107" stroke-width="2"/>
              <rect x="366" y="190" width="42" height="22" rx="6" fill="#BAE6FD" stroke="#4A2107" stroke-width="1.5"/>
              <rect x="368" y="236" width="38" height="18" rx="5" fill="#BAE6FD" stroke="#4A2107" stroke-width="1.5"/>
              <rect x="353" y="184" width="6" height="20" rx="2" fill="#1E293B"/>
              <rect x="415" y="184" width="6" height="20" rx="2" fill="#1E293B"/>
              <rect x="353" y="242" width="6" height="20" rx="2" fill="#1E293B"/>
              <rect x="415" y="242" width="6" height="20" rx="2" fill="#1E293B"/>
              <text x="387" y="308" text-anchor="middle" font-family="Poppins, sans-serif" font-size="10.5" font-weight="700" fill="#5C3D24">Garasi</text>
            </g>

            <!-- Teras & Halaman: tanaman pot, jalan setapak, kursi teras -->
            <rect x="20" y="268" width="308" height="54" rx="10" fill="#BBF7D0" stroke="#166534" stroke-width="2.2" class="room-shape ${state.bab5Room === "teras" ? "is-selected" : ""}" data-room="teras"/>
            <g pointer-events="none">
              <circle cx="48" cy="295" r="14" fill="#22C55E" stroke="#14532D" stroke-width="1.8"/>
              <circle cx="48" cy="295" r="6" fill="#4ADE80"/>
              <rect x="78" y="280" width="52" height="16" rx="5" fill="#C67A30" stroke="#4A2107" stroke-width="1.5"/>
              <rect x="218" y="274" width="44" height="42" rx="6" fill="#FDE68A" stroke="#8A5A2B" stroke-width="1.5"/>
              <circle cx="296" cy="295" r="14" fill="#22C55E" stroke="#14532D" stroke-width="1.8"/>
              <circle cx="296" cy="295" r="6" fill="#4ADE80"/>
              <text x="170" y="313" text-anchor="middle" font-family="Poppins, sans-serif" font-size="10.5" font-weight="700" fill="#166534">Teras &amp; Halaman</text>
            </g>

            <!-- Tanda pintu penghubung -->
            <rect x="230" y="261" width="24" height="7" rx="2" fill="#8C4514" pointer-events="none"/>
            <rect x="153" y="92" width="7" height="22" rx="2" fill="#8C4514" pointer-events="none"/>
            <rect x="153" y="172" width="7" height="22" rx="2" fill="#8C4514" pointer-events="none"/>
            <rect x="327" y="88" width="7" height="20" rx="2" fill="#8C4514" pointer-events="none"/>
          </svg>

          <div>
            <div class="room-buttons" role="group" aria-label="Pilih ruangan">
              ${DATA.bab5.rooms.map((r) => `<button type="button" class="chip-btn ${state.bab5Room === r.id ? "is-active" : ""}" data-room-btn="${r.id}">${escapeHtml(r.nama)}</button>`).join("")}
            </div>
            <div class="info-box">
              <h4>${escapeHtml(room.nama)}</h4>
              <p><strong>Letak:</strong> ${escapeHtml(room.posisi)}.</p>
              <p><strong>Benda di dalam:</strong> ${escapeHtml(room.isi)}</p>
              <p style="margin-bottom:0;"><strong>Fungsi:</strong> ${escapeHtml(room.fungsi)}</p>
            </div>
          </div>
        </div>
      `;
    } else if (state.bab5Slide === 1) {
      const dir = DATA.bab5.compassDirections.find((d) => d.code === state.bab5Compass) || DATA.bab5.compassDirections[0];
      content = `
        <div class="buddy-strip">
          <img src="assets/bolang-chibi-girl.svg" alt="Sahabat Bolang">
          <p><strong>Arah Mata Angin</strong> membantu kita membaca rute perjalanan. Tekan arah U, T, S, atau B untuk memutar kompas!</p>
        </div>

        <div class="lab-grid">
          <div class="compass-stage">
            <svg viewBox="0 0 200 200" class="compass-dial" role="img" aria-label="Kompas menunjuk arah ${escapeHtml(dir.name)}">
              <circle cx="100" cy="100" r="90" fill="#FFD54F" stroke="#4A2107" stroke-width="5"/>
              <circle cx="100" cy="100" r="78" fill="#FFFDF5" stroke="#8C4514" stroke-width="2.5"/>
              <text x="100" y="42" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="20" font-weight="700" fill="#B83B1A">U</text>
              <text x="166" y="107" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="20" font-weight="700" fill="#1F7A2E">T</text>
              <text x="100" y="172" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="20" font-weight="700" fill="#1F7A2E">S</text>
              <text x="34" y="107" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="20" font-weight="700" fill="#1F7A2E">B</text>
              <g class="compass-needle-group" style="transform: rotate(${dir.angle}deg);">
                <polygon points="100,46 113,100 100,91 87,100" fill="#D94E2A" stroke="#4A2107" stroke-width="2"/>
                <polygon points="100,154 113,100 100,109 87,100" fill="#1A5FB4" stroke="#4A2107" stroke-width="2"/>
                <circle cx="100" cy="100" r="9" fill="#FFD54F" stroke="#4A2107" stroke-width="2.5"/>
              </g>
            </svg>
            <div class="compass-controls" role="group" aria-label="Pilih arah kompas">
              ${DATA.bab5.compassDirections.map((c) => `<button type="button" class="chip-btn ${state.bab5Compass === c.code ? "is-active" : ""}" data-compass="${c.code}">${escapeHtml(c.name)} (${c.code})</button>`).join("")}
            </div>
          </div>

          <div>
            <div class="info-box">
              <h4>Menghadap ${escapeHtml(dir.name)} (${dir.code})</h4>
              <p><strong>Kanan:</strong> ${escapeHtml(dir.right)}</p>
              <p><strong>Kiri:</strong> ${escapeHtml(dir.left)}</p>
              <p style="margin-bottom:0;"><strong>Belakang:</strong> ${escapeHtml(dir.back)}</p>
            </div>
            <div class="sun-duo">
              <div class="sun-box">${cartoonArt("sunrise", 44)}<div><strong>Terbit</strong><br><small>Arah Timur</small></div></div>
              <div class="sun-box">${cartoonArt("sunset", 44)}<div><strong>Terbenam</strong><br><small>Arah Barat</small></div></div>
            </div>
          </div>
        </div>
      `;
    } else if (state.bab5Slide === 2) {
      const daratanIcons = ["mountain", "hill", "valley", "lowland", "cape", "beach"];
      const perairanIcons = ["river", "lake", "swamp", "sea", "bay", "strait"];
      const tab = state.bab5FeatureTab;
      content = `
        <figure class="chapter-panorama">
          <img src="assets/bab5-kenampakan.jpg" alt="Panorama kenampakan alam gunung, sungai, pantai, laut dan kenampakan buatan jembatan, jalan, sekolah">
          <figcaption>Kenampakan alam terbentuk secara alami, terdiri atas daratan dan perairan.</figcaption>
        </figure>

        <div class="tab-bar" role="group" aria-label="Pilih jenis kenampakan alam">
          <button type="button" class="tab-btn ${tab === "daratan" ? "is-active" : ""}" data-b5-feat="daratan">Daratan (6)</button>
          <button type="button" class="tab-btn ${tab === "perairan" ? "is-active" : ""}" data-b5-feat="perairan">Perairan (6)</button>
          <button type="button" class="tab-btn ${tab === "sungai" ? "is-active" : ""}" data-b5-feat="sungai">Bagian Sungai (3)</button>
        </div>

        ${
          tab === "daratan"
            ? `<div class="pic-grid">${DATA.bab5.daratan.map((d, i) => `<div class="pic-card">${cartoonArt(daratanIcons[i], 54)}<h4>${escapeHtml(d.nama)}</h4><p>${escapeHtml(d.arti)}</p></div>`).join("")}</div>`
            : tab === "perairan"
            ? `<div class="pic-grid">${DATA.bab5.perairan.map((d, i) => `<div class="pic-card">${cartoonArt(perairanIcons[i], 54)}<h4>${escapeHtml(d.nama)}</h4><p>${escapeHtml(d.arti)}</p></div>`).join("")}</div>`
            : `<div class="pic-grid">${DATA.bab5.bagianSungai.map((b, i) => `<div class="pic-card">${cartoonArt(i === 0 ? "hulu" : i === 1 ? "river" : "estuary", 56)}<h4>${escapeHtml(b.nama)}</h4><p>${escapeHtml(b.arti)}</p></div>`).join("")}</div>`
        }
      `;
    } else if (state.bab5Slide === 3) {
      const buatIcons = ["houseBuilding", "school", "bridge", "dam", "park", "road", "flyover", "tunnel"];
      content = `
        <div class="buddy-strip">
          <img src="assets/bolang-chibi-boy.svg" alt="Bolang">
          <p><strong>Kenampakan Buatan</strong> dibangun oleh manusia. Pada denah, tempat digambar memakai <strong>simbol</strong> supaya mudah dibaca!</p>
        </div>

        <div class="pic-grid">
          ${DATA.bab5.buatan.map((b, i) => `<div class="pic-card">${cartoonArt(buatIcons[i], 52)}<h4>${escapeHtml(b.nama)}</h4><p>${escapeHtml(b.arti)}</p></div>`).join("")}
        </div>
      `;
    } else {
      content = `
        <div class="buddy-strip">
          <img src="assets/bolang-chibi-girl.svg" alt="Sahabat Bolang">
          <p><strong>Tebak Cepat!</strong> Coba jawab dulu di hatimu, lalu ketuk kartunya untuk membuka kunci jawaban.</p>
        </div>
        <div class="flash-grid">
          ${DATA.bab5.cobaPahami
            .map((item, i) => {
              const open = Boolean(state.bab5Flipped[i]);
              return `
                <button type="button" class="flash-card ${open ? "is-flipped" : ""}" data-b5-flip="${i}" aria-pressed="${open}">
                  <span class="flash-q">${escapeHtml(item.q)}</span>
                  ${open ? `<p class="flash-a">${escapeHtml(item.a)}</p>` : `<span class="flash-hint">Ketuk untuk melihat jawaban</span>`}
                </button>
              `;
            })
            .join("")}
        </div>
      `;
    }

    return `
      ${renderHud(true, "menu", "MENU")}
      ${renderHeaderSign("BAB 5: LINGKUNGAN SEKITARKU", "Denah, Arah Mata Angin, Kenampakan Alam & Buatan")}

      <div class="slide-dots" role="tablist" aria-label="Pilih kartu materi Bab 5">
        ${slides.map((label, idx) => `<button type="button" role="tab" aria-selected="${state.bab5Slide === idx}" class="slide-dot-btn ${state.bab5Slide === idx ? "is-active" : ""}" data-b5-slide="${idx}">${label}</button>`).join("")}
      </div>

      <div class="wood-board">
        <div class="parchment-inner">
          ${content}
          <div class="slide-footer-nav">
            ${
              state.bab5Slide > 0
                ? `<button type="button" class="btn btn-wood" id="b5-prev">Sebelumnya</button>`
                : `<a href="#tp" class="btn btn-parchment btn-small" data-nav="tp">Lihat TP Bab 5</a>`
            }
            <span class="tag tag-gold">Kartu ${state.bab5Slide + 1} / ${slides.length}</span>
            ${
              state.bab5Slide < slides.length - 1
                ? `<button type="button" class="btn btn-green" id="b5-next">Lanjut</button>`
                : `<a href="#games" class="btn btn-green" data-nav="games">Mainkan Games Bab 5</a>`
            }
          </div>
        </div>
      </div>
    `;
  }

  function bindBab5Events() {
    document.querySelectorAll("[data-b5-slide]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopNarration(false);
        playTone("nav");
        state.bab5Slide = Number(btn.getAttribute("data-b5-slide"));
        renderCurrentView();
      });
    });
    const prev = document.getElementById("b5-prev");
    const next = document.getElementById("b5-next");
    if (prev) prev.addEventListener("click", () => { stopNarration(false); playTone("nav"); state.bab5Slide -= 1; renderCurrentView(); });
    if (next) next.addEventListener("click", () => { stopNarration(false); playTone("nav"); state.bab5Slide += 1; renderCurrentView(); });

    document.querySelectorAll("[data-room], [data-room-btn]").forEach((el) => {
      el.addEventListener("click", () => {
        state.bab5Room = el.getAttribute("data-room") || el.getAttribute("data-room-btn");
        playTone("step");
        renderCurrentView();
      });
    });
    document.querySelectorAll("[data-compass]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.bab5Compass = btn.getAttribute("data-compass");
        playTone("step");
        renderCurrentView();
      });
    });
    document.querySelectorAll("[data-b5-feat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        playTone("step");
        state.bab5FeatureTab = btn.getAttribute("data-b5-feat");
        renderCurrentView();
      });
    });
    document.querySelectorAll("[data-b5-flip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = btn.getAttribute("data-b5-flip");
        state.bab5Flipped[i] = !state.bab5Flipped[i];
        playTone("step");
        renderCurrentView();
      });
    });
  }

  // 5. MATERI BAB 6 (5 Kartu Visual Interaktif, Ringkas & Ramah Anak!)
  function renderBab6View() {
    const slides = ["1. Daerah & Ibu Kota", "2. Desa & Kelurahan", "3. Tangga Wilayah", "4. Tugas Pemimpin", "5. Istilah & Proyek"];
    let content = "";

    if (state.bab6Slide === 0) {
      content = `
        <figure class="chapter-panorama">
          <img src="assets/bab6-masyarakat.jpg" alt="Ilustrasi suasana desa dan kota dengan balai desa, kantor pemerintahan, puskesmas, sekolah, dan musyawarah warga">
          <figcaption>Setiap daerah punya lambang khas, pemimpin, dan ibu kota untuk melayani masyarakat.</figcaption>
        </figure>
        <div class="pic-grid pic-grid--2">
          <div class="pic-card">${cartoonArt("civic", 54)}<h4>Pusat Pemerintahan</h4><p>Tempat kantor pemerintahan melayani warga.</p></div>
          <div class="pic-card">${cartoonArt("school", 54)}<h4>Pusat Pendidikan</h4><p>Terdapat banyak sekolah dan tempat belajar.</p></div>
          <div class="pic-card">${cartoonArt("info", 54)}<h4>Pusat Informasi</h4><p>Menyebarkan berita lewat TV, radio, dan internet.</p></div>
          <div class="pic-card">${cartoonArt("market", 54)}<h4>Pusat Ekonomi</h4><p>Pusat perdagangan dan kegiatan usaha warga.</p></div>
        </div>
      `;
    } else if (state.bab6Slide === 1) {
      content = `
        <div class="pic-grid pic-grid--2" style="margin-bottom: 14px;">
          <div class="pic-card">
            <span class="tag tag-green">Wilayah Perdesaan</span>
            ${cartoonArt("village", 64)}
            <h4>Desa</h4>
            <p>Dipimpin <strong>Kepala Desa</strong> (dipilih warga lewat <strong>Pilkades</strong>). Umumnya bekerja bertani &amp; beternak.</p>
          </div>
          <div class="pic-card">
            <span class="tag tag-sky">Umumnya Perkotaan</span>
            ${cartoonArt("civic", 64)}
            <h4>Kelurahan</h4>
            <p>Dipimpin <strong>Lurah</strong> (ditunjuk Bupati/Wali Kota). Pekerjaan warga lebih beragam.</p>
          </div>
        </div>

        <div class="pic-grid">
          <div class="pic-card">${cartoonArt("map", 48)}<h4>Sebutan Lain Desa</h4><p><strong>Nagari</strong> (Sumbar), <strong>Gampong</strong> (Aceh), <strong>Kampung</strong> (Papua).</p></div>
          <div class="pic-card">${cartoonArt("group", 48)}<h4>Ketentuan RT</h4><p>1 RT terdiri dari paling sedikit <strong>30 kepala keluarga</strong>.</p></div>
          <div class="pic-card">${cartoonArt("neighborhood", 48)}<h4>Ketentuan RW</h4><p>1 RW terdiri dari <strong>3 sampai 10 RT</strong>.</p></div>
        </div>
      `;
    } else if (state.bab6Slide === 2) {
      const sel = DATA.bab6.wilayah.find((w) => w.level === state.bab6Level) || DATA.bab6.wilayah[0];
      const levelArtMap = { 1: "leaderMayor", 2: "leaderMayor", 3: "leader", 4: "leaderVillage", 5: "group", 6: "group" };
      content = `
        <div class="buddy-strip">
          <img src="assets/bolang-chibi-boy.svg" alt="Bolang">
          <p><strong>Di Manakah Aku di Peta?</strong> Klik salah satu tingkatan wilayah dari Provinsi (terbesar) sampai RT (terdekat rumahmu)!</p>
        </div>

        <div class="lab-grid">
          <div class="hierarchy-rings" role="group" aria-label="Pilih tingkatan wilayah">
            ${DATA.bab6.wilayah
              .map(
                (w) => `
                  <button type="button" class="ring-btn ${state.bab6Level === w.level ? "is-active" : ""}" data-wilayah-level="${w.level}">
                    <span><strong>${w.level}.</strong> ${escapeHtml(w.nama)}</span>
                    <span class="ring-sub">${escapeHtml(w.pemimpin)}</span>
                  </button>
                `
              )
              .join("")}
          </div>

          <div class="info-box">
            <div style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">
              ${cartoonArt(levelArtMap[sel.level] || "leader", 50)}
              <div>
                <span class="tag tag-brick">Tingkat ${sel.level} dari 6</span>
                <h4 style="margin:4px 0 0;">${escapeHtml(sel.nama)}</h4>
              </div>
            </div>
            <p><strong>Pemimpin:</strong> ${escapeHtml(sel.pemimpin)}</p>
            <p><strong>Penentuan:</strong> ${escapeHtml(sel.cara)}</p>
            <p style="margin-bottom:0;"><strong>Tugas:</strong> ${escapeHtml(sel.peran)}</p>
          </div>
        </div>
      `;
    } else if (state.bab6Slide === 3) {
      content = `
        <div class="pic-grid pic-grid--2" style="margin-bottom: 14px;">
          <div class="pic-card">${cartoonArt("group", 54)}<h4>Ketua RT &amp; Ketua RW</h4><p>Menjadi penghubung komunikasi warga dengan desa atau kelurahan.</p></div>
          <div class="pic-card">${cartoonArt("leaderVillage", 54)}<h4>Lurah &amp; Kepala Desa</h4><p>Melakukan kegiatan pemberdayaan masyarakat setempat.</p></div>
          <div class="pic-card">${cartoonArt("leader", 54)}<h4>Camat</h4><p>Mengoordinasikan kegiatan pemberdayaan di tingkat kecamatan.</p></div>
          <div class="pic-card">${cartoonArt("leaderMayor", 54)}<h4>Bupati &amp; Wali Kota</h4><p>Melindungi warga serta melayani pendidikan dan kesehatan daerah.</p></div>
        </div>

        <div class="sun-duo">
          <div class="info-box"><h4>Pilkada</h4><p style="margin:0;">Pemilihan <strong>Bupati atau Wali Kota</strong> oleh rakyat daerah.</p></div>
          <div class="info-box"><h4>Pilkades</h4><p style="margin:0;">Pemilihan <strong>Kepala Desa</strong> secara langsung oleh warga desa.</p></div>
        </div>
      `;
    } else {
      const savedProj = safeGetStorage(STORAGE_KEYS.miniProject, { provinsi: "", kotakab: "", kecamatan: "", desakel: "", rw: "", rt: "" });
      content = `
        <h3 style="margin-bottom: 10px;">Ketuk Kartu untuk Membuka Arti Istilah</h3>
        <div class="flash-grid flash-grid--3" style="margin-bottom: 18px;">
          ${DATA.bab6.glosarium
            .map((g, i) => {
              const open = Boolean(state.bab6Flipped[i]);
              return `
                <button type="button" class="flash-card ${open ? "is-flipped" : ""}" data-glossary="${i}" aria-pressed="${open}">
                  <span class="flash-q">${escapeHtml(g.istilah)}</span>
                  ${open ? `<p class="flash-a">${escapeHtml(g.arti)}</p>` : `<span class="flash-hint">Ketuk untuk arti</span>`}
                </button>
              `;
            })
            .join("")}
        </div>

        <div class="info-box">
          <h4>Proyek Mini: Wilayah Tempat Tinggalku</h4>
          <form id="mini-project-form" novalidate style="margin-top: 10px;">
            <div class="form-grid-2">
              <label class="field-group"><span class="field-label">Provinsi</span><input type="text" class="field-input" name="provinsi" value="${escapeHtml(savedProj.provinsi)}" placeholder="Nama provinsi"></label>
              <label class="field-group"><span class="field-label">Kota / Kabupaten</span><input type="text" class="field-input" name="kotakab" value="${escapeHtml(savedProj.kotakab)}" placeholder="Nama kota atau kabupaten"></label>
              <label class="field-group"><span class="field-label">Kecamatan</span><input type="text" class="field-input" name="kecamatan" value="${escapeHtml(savedProj.kecamatan)}" placeholder="Nama kecamatan"></label>
              <label class="field-group"><span class="field-label">Desa / Kelurahan</span><input type="text" class="field-input" name="desakel" value="${escapeHtml(savedProj.desakel)}" placeholder="Nama desa atau kelurahan"></label>
              <label class="field-group"><span class="field-label">RW</span><input type="text" class="field-input" name="rw" value="${escapeHtml(savedProj.rw)}" placeholder="Contoh: RW 03"></label>
              <label class="field-group"><span class="field-label">RT</span><input type="text" class="field-input" name="rt" value="${escapeHtml(savedProj.rt)}" placeholder="Contoh: RT 02"></label>
            </div>
            <p class="form-error" id="proj-error" role="alert" hidden></p>
            <p class="form-success" id="proj-success" role="status" hidden></p>
            <button type="submit" class="btn btn-brick btn-small">Simpan Catatan Wilayahku</button>
          </form>
        </div>
      `;
    }

    return `
      ${renderHud(true, "menu", "MENU")}
      ${renderHeaderSign("BAB 6: BAGIAN DARI MASYARAKAT", "Wilayah Tempat Tinggal & Pemerintahan Daerah")}

      <div class="slide-dots" role="tablist" aria-label="Pilih kartu materi Bab 6">
        ${slides.map((label, idx) => `<button type="button" role="tab" aria-selected="${state.bab6Slide === idx}" class="slide-dot-btn ${state.bab6Slide === idx ? "is-active" : ""}" data-b6-slide="${idx}">${label}</button>`).join("")}
      </div>

      <div class="wood-board">
        <div class="parchment-inner">
          ${content}
          <div class="slide-footer-nav">
            ${
              state.bab6Slide > 0
                ? `<button type="button" class="btn btn-wood" id="b6-prev">Sebelumnya</button>`
                : `<a href="#tp" class="btn btn-parchment btn-small" data-nav="tp">Lihat TP Bab 6</a>`
            }
            <span class="tag tag-gold">Kartu ${state.bab6Slide + 1} / ${slides.length}</span>
            ${
              state.bab6Slide < slides.length - 1
                ? `<button type="button" class="btn btn-green" id="b6-next">Lanjut</button>`
                : `<a href="#games" class="btn btn-green" data-nav="games">Mainkan Games Bab 6</a>`
            }
          </div>
        </div>
      </div>
    `;
  }

  function bindBab6Events() {
    document.querySelectorAll("[data-b6-slide]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopNarration(false);
        playTone("nav");
        state.bab6Slide = Number(btn.getAttribute("data-b6-slide"));
        renderCurrentView();
      });
    });
    const prev = document.getElementById("b6-prev");
    const next = document.getElementById("b6-next");
    if (prev) prev.addEventListener("click", () => { stopNarration(false); playTone("nav"); state.bab6Slide -= 1; renderCurrentView(); });
    if (next) next.addEventListener("click", () => { stopNarration(false); playTone("nav"); state.bab6Slide += 1; renderCurrentView(); });

    document.querySelectorAll("[data-wilayah-level]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.bab6Level = Number(btn.getAttribute("data-wilayah-level"));
        playTone("step");
        renderCurrentView();
      });
    });
    document.querySelectorAll("[data-glossary]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = btn.getAttribute("data-glossary");
        state.bab6Flipped[idx] = !state.bab6Flipped[idx];
        playTone("step");
        renderCurrentView();
      });
    });
    const projForm = document.getElementById("mini-project-form");
    if (projForm) {
      projForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(projForm);
        const payload = {
          provinsi: String(fd.get("provinsi") || "").trim(),
          kotakab: String(fd.get("kotakab") || "").trim(),
          kecamatan: String(fd.get("kecamatan") || "").trim(),
          desakel: String(fd.get("desakel") || "").trim(),
          rw: String(fd.get("rw") || "").trim(),
          rt: String(fd.get("rt") || "").trim()
        };
        const errEl = document.getElementById("proj-error");
        const okEl = document.getElementById("proj-success");
        if (!payload.provinsi && !payload.kotakab && !payload.desakel) {
          errEl.textContent = "Isi minimal satu kolom wilayah tempat tinggalmu dulu.";
          errEl.hidden = false;
          okEl.hidden = true;
          return;
        }
        errEl.hidden = true;
        safeSetStorage(STORAGE_KEYS.miniProject, payload);
        okEl.textContent = "Catatan wilayahmu berhasil disimpan!";
        okEl.hidden = false;
        playTone("correct");
      });
    }
  }

  // 6. KUIS
  function initQuiz(mode) {
    state.quizMode = mode;
    if (mode === "bab5") state.quizQuestions = [...DATA.quiz.bab5];
    else if (mode === "bab6") state.quizQuestions = [...DATA.quiz.bab6];
    else state.quizQuestions = [...DATA.quiz.bab5.slice(0, 5), ...DATA.quiz.bab6.slice(0, 5)];
    state.quizIndex = 0;
    state.quizScore = 0;
    state.quizSelected = null;
    state.quizFinished = false;
  }

  function renderQuizView() {
    const total = state.quizQuestions.length;
    const current = state.quizQuestions[state.quizIndex];
    const letters = ["A", "B", "C", "D"];
    let stageHtml = "";

    if (state.quizFinished) {
      const pct = Math.round((state.quizScore / total) * 100);
      const badge = pct >= 85 ? "Ahli Petualangan Nusantara" : pct >= 60 ? "Penjelajah Tangguh" : "Penjelajah Pemula";
      stageHtml = `
        <div class="result-banner">
          <div class="result-score-ring"><span class="result-score-num">${pct}</span><small>Nilai</small></div>
          <div>
            <span class="tag tag-gold" style="margin-bottom: 8px;">Lencana: ${escapeHtml(badge)}</span>
            <h2>Misi Kuis Selesai!</h2>
            <p>Benar <strong>${state.quizScore} dari ${total} soal</strong>.</p>
            <div class="hud-group">
              <button type="button" class="btn btn-brick btn-small" id="quiz-retry-btn">Ulangi Kuis</button>
              <button type="button" class="btn btn-green btn-small" id="quiz-switch-final">Coba Final Mission</button>
            </div>
          </div>
        </div>
      `;
    } else if (current) {
      const answered = state.quizSelected !== null;
      const ok = state.quizSelected === current.answer;
      const pctBar = Math.round(((state.quizIndex + (answered ? 1 : 0)) / total) * 100);
      stageHtml = `
        <div class="quiz-meta">
          <span>Soal ${state.quizIndex + 1} dari ${total} (${escapeHtml(current.bab)})</span>
          <span>Skor: ${state.quizScore}</span>
        </div>
        <div class="progress-track" aria-hidden="true"><div class="progress-fill" style="width:${pctBar}%"></div></div>
        <h2 class="quiz-question">${escapeHtml(current.q)}</h2>
        <div class="option-list" role="group" aria-label="Pilihan jawaban">
          ${current.options
            .map((opt, idx) => {
              let cls = "";
              if (answered) {
                if (idx === current.answer) cls = "is-correct";
                else if (idx === state.quizSelected) cls = "is-wrong";
              }
              return `<button type="button" class="option-btn ${cls}" data-quiz-opt="${idx}" ${answered ? "disabled" : ""}><span class="option-letter">${letters[idx]}</span><span>${escapeHtml(opt)}</span></button>`;
            })
            .join("")}
        </div>
        ${
          answered
            ? `
              <div class="feedback-box ${ok ? "is-correct" : "is-wrong"}" role="status">
                <strong>${ok ? "Jawaban Benar!" : "Belum Tepat."}</strong> ${escapeHtml(current.explain)}
              </div>
              <div class="quiz-footer">
                <span></span>
                <button type="button" class="btn btn-green" id="quiz-next-btn">${state.quizIndex + 1 < total ? "Soal Berikutnya" : "Lihat Skor Akhir"}</button>
              </div>
            `
            : ""
        }
      `;
    }

    return `
      ${renderHud(true, "menu", "MENU")}
      ${renderHeaderSign("KUIS PETUALANGAN", "Pilih paket kuis dan uji pemahamanmu!")}

      <div class="quiz-mode-grid" role="group" aria-label="Pilih paket kuis">
        <button type="button" class="mode-card ${state.quizMode === "bab5" ? "is-active" : ""}" data-quiz-mode="bab5">
          <span class="tag tag-gold">7 Soal</span><h3>Kuis Bab 5</h3><p>Denah, kompas &amp; kenampakan.</p>
        </button>
        <button type="button" class="mode-card ${state.quizMode === "bab6" ? "is-active" : ""}" data-quiz-mode="bab6">
          <span class="tag tag-gold">7 Soal</span><h3>Kuis Bab 6</h3><p>Wilayah &amp; tugas pemimpin.</p>
        </button>
        <button type="button" class="mode-card ${state.quizMode === "final" ? "is-active" : ""}" data-quiz-mode="final">
          <span class="tag tag-gold">10 Soal</span><h3>Final Mission</h3><p>Gabungan Bab 5 &amp; Bab 6.</p>
        </button>
      </div>

      <section class="wood-board"><div class="parchment-inner">${stageHtml}</div></section>

      <section class="wood-board" aria-labelledby="uraian-title">
        <div class="parchment-inner">
          <h2 id="uraian-title">Latihan Uraian Singkat</h2>
          <div class="pic-grid pic-grid--2" style="margin-top: 10px;">
            ${DATA.quiz.uraian
              .map((item, idx) => {
                const open = Boolean(state.essayOpen[idx]);
                return `
                  <div class="info-box">
                    <span class="tag ${item.bab === "Bab 5" ? "tag-green" : "tag-brick"}" style="margin-bottom:6px;">${escapeHtml(item.bab)}</span>
                    <p style="font-weight:700;">${idx + 1}. ${escapeHtml(item.q)}</p>
                    <label class="field-group"><span class="sr-only">Jawaban uraian ${idx + 1}</span><textarea class="field-textarea" style="min-height:66px;" placeholder="Tulis jawabanmu..."></textarea></label>
                    <button type="button" class="btn btn-parchment btn-small" data-essay-toggle="${idx}" aria-expanded="${open}">${open ? "Sembunyikan Poin" : "Lihat Poin Jawaban"}</button>
                    ${open ? `<p style="margin:8px 0 0; font-size:0.88rem; color:var(--green-dark);"><strong>Poin Pembahasan:</strong> ${escapeHtml(item.poin)}</p>` : ""}
                  </div>
                `;
              })
              .join("")}
          </div>
        </div>
      </section>
    `;
  }

  function bindQuizEvents() {
    document.querySelectorAll("[data-quiz-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopNarration(false);
        playTone("nav");
        initQuiz(btn.getAttribute("data-quiz-mode"));
        renderCurrentView();
      });
    });
    document.querySelectorAll("[data-quiz-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.quizSelected !== null) return;
        const picked = Number(btn.getAttribute("data-quiz-opt"));
        const current = state.quizQuestions[state.quizIndex];
        state.quizSelected = picked;
        if (picked === current.answer) { state.quizScore += 1; playTone("correct"); }
        else playTone("wrong");
        renderCurrentView();
      });
    });
    const nextBtn = document.getElementById("quiz-next-btn");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        stopNarration(false);
        if (state.quizIndex + 1 < state.quizQuestions.length) {
          state.quizIndex += 1;
          state.quizSelected = null;
          playTone("nav");
        } else {
          state.quizFinished = true;
          markProgress("kuis");
          playTone("win");
        }
        renderCurrentView();
      });
    }
    const retryBtn = document.getElementById("quiz-retry-btn");
    if (retryBtn) retryBtn.addEventListener("click", () => { initQuiz(state.quizMode); renderCurrentView(); });
    const swBtn = document.getElementById("quiz-switch-final");
    if (swBtn) swBtn.addEventListener("click", () => { initQuiz("final"); renderCurrentView(); });
    document.querySelectorAll("[data-essay-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = btn.getAttribute("data-essay-toggle");
        state.essayOpen[i] = !state.essayOpen[i];
        playTone("step");
        renderCurrentView();
      });
    });
  }

  // 7. RUANG DISKUSI
  function getDiscussionPosts() {
    return safeGetStorage(STORAGE_KEYS.discussions, []);
  }

  function renderDiscussionView() {
    const allPosts = getDiscussionPosts();
    const activePrompt = DATA.discussionPrompts.find((p) => p.id === state.discussionTopic) || DATA.discussionPrompts[0];
    const filtered = allPosts.filter((post) => {
      const okTopic = state.discussionFilter === "all" || post.topicId === state.discussionFilter;
      const q = state.discussionSearch.trim().toLowerCase();
      const okQ = !q || post.author.toLowerCase().includes(q) || post.message.toLowerCase().includes(q) || post.topicTitle.toLowerCase().includes(q);
      return okTopic && okQ;
    });

    let feedHtml = "";
    if (state.discussionError) {
      feedHtml = `<div class="state-box" role="alert"><h3>Penyimpanan Bermasalah</h3><p>${escapeHtml(state.discussionError)}</p><button type="button" class="btn btn-parchment btn-small" id="disc-clear-err">Coba Lagi</button></div>`;
    } else if (state.discussionLoading) {
      feedHtml = `<div class="state-box" role="status"><h3>Menyimpan Tanggapanmu...</h3><p>Sebentar ya, pendapatmu sedang ditambahkan ke papan diskusi.</p></div>`;
    } else if (allPosts.length === 0) {
      feedHtml = `<div class="state-box"><h3>Belum Ada Tanggapan di Papan Diskusi</h3><p>Ayo jadi yang pertama menulis ceritamu di formulir sebelah kiri!</p><button type="button" class="btn btn-sky btn-small" id="disc-focus-form">Tulis Tanggapan Pertama</button></div>`;
    } else if (filtered.length === 0) {
      feedHtml = `<div class="state-box"><h3>Tidak Ada Tanggapan Cocok</h3><p>Coba tampilkan semua topik untuk melihat kiriman lain.</p><button type="button" class="btn btn-parchment btn-small" id="disc-reset-filter">Tampilkan Semua</button></div>`;
    } else {
      feedHtml = `<div class="post-list">${filtered
        .map(
          (post) => `
            <article class="post-card">
              <div class="post-head">
                <div>
                  <span class="post-author">${escapeHtml(post.author)}</span>
                  <span class="tag tag-soft" style="margin-left:6px;">${escapeHtml(post.kelas)}</span>
                  <div class="post-time">${escapeHtml(post.topicTitle)} | ${escapeHtml(post.time)}</div>
                </div>
                <span class="tag ${post.bab === "Bab 5" ? "tag-green" : "tag-brick"}">${escapeHtml(post.bab)}</span>
              </div>
              <p class="post-body">${escapeHtml(post.message)}</p>
              <div class="post-actions">
                <button type="button" class="btn btn-parchment btn-small" data-like-post="${post.id}">Setuju (${post.likes || 0})</button>
                <button type="button" class="btn btn-parchment btn-small" data-del-post="${post.id}">Hapus</button>
              </div>
            </article>
          `
        )
        .join("")}</div>`;
    }

    return `
      ${renderHud(true, "menu", "MENU")}
      ${renderHeaderSign("RUANG DISKUSI", "Ceritakan pendapatmu bersama teman sekelas!")}

      <p class="form-success" id="disc-copy-status" role="status" hidden></p>

      <div class="discussion-layout">
        <section class="wood-board" aria-labelledby="compose-disc-title">
          <div class="parchment-inner">
            <h2 id="compose-disc-title">1. Pilih Topik</h2>
            <div class="prompt-picker" role="group" aria-label="Pilih topik diskusi">
              ${DATA.discussionPrompts
                .map(
                  (p) => `
                    <button type="button" class="prompt-option ${state.discussionTopic === p.id ? "is-active" : ""}" data-disc-prompt="${p.id}">
                      <span class="tag ${p.bab === "Bab 5" ? "tag-green" : "tag-brick"}">${escapeHtml(p.bab)}</span>
                      <strong>${escapeHtml(p.title)}</strong>
                    </button>
                  `
                )
                .join("")}
            </div>

            <div class="info-box" style="margin-bottom: 14px;">
              <h4>Pertanyaan Diskusi</h4>
              <p style="margin:0;">${escapeHtml(activePrompt.prompt)}</p>
            </div>

            <form id="discussion-form" novalidate>
              <div class="form-grid-2">
                <label class="field-group"><span class="field-label">Namamu</span><input type="text" id="disc-author" class="field-input" placeholder="Tulis namamu" required></label>
                <label class="field-group"><span class="field-label">Kelas</span><input type="text" id="disc-kelas" class="field-input" value="Kelas III" placeholder="Kelas III"></label>
              </div>
              <label class="field-group"><span class="field-label">Cerita / Pendapatmu</span><textarea id="disc-message" class="field-textarea" placeholder="Tulis jawabanmu di sini..." required></textarea></label>
              <p class="form-error" id="disc-form-error" role="alert" hidden></p>
              <button type="submit" class="btn btn-sky" ${state.discussionLoading ? "disabled" : ""}>${state.discussionLoading ? "Menyimpan..." : "Kirim Tanggapan"}</button>
            </form>
          </div>
        </section>

        <section class="wood-board" aria-labelledby="feed-disc-title">
          <div class="parchment-inner">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
              <h2 id="feed-disc-title" style="margin:0;">Papan Tanggapan (${allPosts.length})</h2>
              <button type="button" class="btn btn-brick btn-small" id="copy-disc-btn">Salin Rekap</button>
            </div>
            <div class="form-grid-2" style="margin-bottom: 12px;">
              <label class="field-group" style="margin-bottom:0;">
                <span class="field-label">Filter Topik</span>
                <select id="disc-filter-select" class="field-select">
                  <option value="all" ${state.discussionFilter === "all" ? "selected" : ""}>Semua Topik</option>
                  ${DATA.discussionPrompts.map((p) => `<option value="${p.id}" ${state.discussionFilter === p.id ? "selected" : ""}>${escapeHtml(p.bab)}: ${escapeHtml(p.title)}</option>`).join("")}
                </select>
              </label>
              <label class="field-group" style="margin-bottom:0;">
                <span class="field-label">Cari</span>
                <input type="search" id="disc-search-input" class="field-input" value="${escapeHtml(state.discussionSearch)}" placeholder="Cari nama atau isi...">
              </label>
            </div>
            ${feedHtml}
          </div>
        </section>
      </div>
    `;
  }

  function bindDiscussionEvents() {
    document.querySelectorAll("[data-disc-prompt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        playTone("step");
        state.discussionTopic = btn.getAttribute("data-disc-prompt");
        renderCurrentView();
      });
    });
    const filterSel = document.getElementById("disc-filter-select");
    if (filterSel) filterSel.addEventListener("change", () => { state.discussionFilter = filterSel.value; renderCurrentView(); });
    const searchInput = document.getElementById("disc-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        state.discussionSearch = searchInput.value;
        renderCurrentView();
        const r = document.getElementById("disc-search-input");
        if (r) { r.focus(); r.setSelectionRange(r.value.length, r.value.length); }
      });
    }
    const focusBtn = document.getElementById("disc-focus-form");
    if (focusBtn) focusBtn.addEventListener("click", () => { const i = document.getElementById("disc-author"); if (i) i.focus(); });
    const resetBtn = document.getElementById("disc-reset-filter");
    if (resetBtn) resetBtn.addEventListener("click", () => { state.discussionFilter = "all"; state.discussionSearch = ""; renderCurrentView(); });
    const clearErr = document.getElementById("disc-clear-err");
    if (clearErr) clearErr.addEventListener("click", () => { state.discussionError = ""; renderCurrentView(); });

    const form = document.getElementById("discussion-form");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const author = document.getElementById("disc-author").value.trim();
        const kelas = document.getElementById("disc-kelas").value.trim() || "Kelas III";
        const message = document.getElementById("disc-message").value.trim();
        const errEl = document.getElementById("disc-form-error");
        if (author.length < 2) { errEl.textContent = "Tulis namamu minimal 2 huruf dulu ya."; errEl.hidden = false; return; }
        if (message.length < 8) { errEl.textContent = "Tulis ceritamu minimal 8 huruf agar jelas dibaca."; errEl.hidden = false; return; }
        errEl.hidden = true;
        const promptObj = DATA.discussionPrompts.find((p) => p.id === state.discussionTopic) || DATA.discussionPrompts[0];
        state.discussionLoading = true;
        renderCurrentView();
        window.setTimeout(() => {
          const posts = getDiscussionPosts();
          const timeLabel = new Date().toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
          posts.unshift({ id: `post-${Date.now()}`, topicId: promptObj.id, topicTitle: promptObj.title, bab: promptObj.bab, author, kelas, message, time: timeLabel, likes: 0 });
          const saved = safeSetStorage(STORAGE_KEYS.discussions, posts);
          state.discussionLoading = false;
          state.discussionError = saved ? "" : "Browser membatasi penyimpanan lokal.";
          if (saved) playTone("correct");
          renderCurrentView();
        }, 200);
      });
    }
    document.querySelectorAll("[data-like-post]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-like-post");
        safeSetStorage(STORAGE_KEYS.discussions, getDiscussionPosts().map((p) => (p.id === id ? { ...p, likes: (p.likes || 0) + 1 } : p)));
        playTone("step");
        renderCurrentView();
      });
    });
    document.querySelectorAll("[data-del-post]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-post");
        safeSetStorage(STORAGE_KEYS.discussions, getDiscussionPosts().filter((p) => p.id !== id));
        renderCurrentView();
      });
    });
    const copyBtn = document.getElementById("copy-disc-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        const posts = getDiscussionPosts();
        const statusEl = document.getElementById("disc-copy-status");
        if (posts.length === 0) { statusEl.textContent = "Belum ada tanggapan untuk disalin."; statusEl.hidden = false; return; }
        const text = posts.map((p, i) => `${i + 1}. [${p.bab} - ${p.topicTitle}] ${p.author} (${p.kelas}): ${p.message}`).join("\n");
        try { await navigator.clipboard.writeText(text); statusEl.textContent = `Berhasil menyalin ${posts.length} tanggapan.`; }
        catch { statusEl.textContent = "Salin manual langsung dari papan tanggapan."; }
        statusEl.hidden = false;
      });
    }
  }

  // 8. GAMES (4 Misi Interaktif)
  function initMapMission(idx) {
    const m = DATA.games.mapMissions[idx] || DATA.games.mapMissions[0];
    state.mapMissionIdx = idx;
    state.mapPos = { r: m.start.r, c: m.start.c };
    state.mapSteps = 0;
    state.mapMsg = "Ketuk petak di dekat Bolang atau tombol arah untuk melangkah.";
    state.mapDone = false;
  }

  function moveMapPlayer(dr, dc, dirName) {
    if (state.mapDone) return;
    const nr = state.mapPos.r + dr;
    const nc = state.mapPos.c + dc;
    if (nr < 0 || nr > 4 || nc < 0 || nc > 4) { state.mapMsg = `Tepi peta sebelah ${dirName}. Pilih arah lain.`; playTone("wrong"); renderCurrentView(); return; }
    const cell = DATA.games.mapGrid[nr][nc];
    if (cell.type === "water") { state.mapMsg = `Ada Sungai di arah ${dirName}! Lewati petak Jembatan.`; playTone("wrong"); renderCurrentView(); return; }
    state.mapPos = { r: nr, c: nc };
    state.mapSteps += 1;
    const m = DATA.games.mapMissions[state.mapMissionIdx];
    if (nr === m.goal.r && nc === m.goal.c) {
      state.mapDone = true;
      state.mapMsg = `Hore! Sampai di ${cell.label} dalam ${state.mapSteps} langkah!`;
      markProgress("gameMap");
      playTone("win");
    } else {
      state.mapMsg = `Ke ${dirName} menuju ${cell.label}.`;
      playTone("step");
    }
    renderCurrentView();
  }

  function resetLadderGame() {
    const base = [...DATA.games.wilayahOrder];
    state.ladderItems = [base[2], base[5], base[0], base[4], base[1], base[3]];
    state.ladderChecked = false;
    state.ladderScore = 0;
  }

  function getMapCellIcon(label) {
    const low = label.toLowerCase();
    if (low.includes("rumah")) return cartoonArt("house", 24);
    if (low.includes("sdn")) return cartoonArt("school", 24);
    if (low.includes("sungai")) return cartoonArt("river", 24);
    if (low.includes("waduk")) return cartoonArt("dam", 24);
    if (low.includes("jembatan")) return cartoonArt("bridge", 24);
    if (low.includes("bukit")) return cartoonArt("hill", 24);
    if (low.includes("taman")) return cartoonArt("park", 24);
    if (low.includes("kebun")) return cartoonArt("garden", 24);
    if (low.includes("sawah")) return cartoonArt("paddy", 24);
    if (low.includes("lapangan")) return cartoonArt("field", 24);
    if (low.includes("jl.")) return cartoonArt("road", 24);
    if (low.includes("halte")) return cartoonArt("busstop", 24);
    if (low.includes("toko buku")) return cartoonArt("book", 24);
    if (low.includes("pasar")) return cartoonArt("market", 24);
    if (low.includes("pos rt")) return cartoonArt("post", 24);
    if (low.includes("masjid")) return cartoonArt("mosque", 24);
    if (low.includes("balai")) return cartoonArt("civic", 24);
    if (low.includes("klinik")) return cartoonArt("clinic", 24);
    return cartoonArt("village", 24);
  }

  function getSortCardArtKey(nama) {
    const map = {
      Gunung: "mountain",
      Jembatan: "bridge",
      Danau: "lake",
      Tanjung: "cape",
      Waduk: "dam",
      Teluk: "bay",
      Lembah: "valley",
      Terowongan: "tunnel",
      Selat: "strait",
      Pantai: "beach",
      "Jalan Layang": "flyover",
      Rawa: "swamp"
    };
    return map[nama] || "map";
  }

  function renderGamesView() {
    let boardHtml = "";
    if (state.gameTab === "map") {
      const m = DATA.games.mapMissions[state.mapMissionIdx];
      boardHtml = `
        <div class="map-game-layout">
          <div class="map-area-head">
            <span class="tag tag-green" style="margin-bottom:4px;">Bab 5 | Misi ${state.mapMissionIdx + 1}/3</span>
            <h2>${escapeHtml(m.title)}</h2>
          </div>

          <div class="map-area-board">
            <div class="map-compass-legend"><span>U = Atas | S = Bawah</span><span>B = Kiri | T = Kanan</span></div>
            <div class="map-grid" role="grid" aria-label="Peta lingkungan 5 kali 5 bersimbol">
              ${DATA.games.mapGrid
                .map((row, r) =>
                  row
                    .map((cell, c) => {
                      const isP = state.mapPos.r === r && state.mapPos.c === c;
                      const isG = m.goal.r === r && m.goal.c === c;
                      const isAdj = !state.mapDone && Math.abs(state.mapPos.r - r) + Math.abs(state.mapPos.c - c) === 1;
                      const cls = [
                        "map-cell",
                        cell.type === "water" ? "is-water" : "",
                        cell.type === "bridge" ? "is-bridge" : "",
                        isG ? "is-goal" : "",
                        isP ? "is-player" : "",
                        isAdj && cell.type !== "water" ? "is-adjacent" : ""
                      ].join(" ");
                      return `<div class="${cls}" role="gridcell" data-map-cell="1" data-r="${r}" data-c="${c}"><span class="map-cell-icon" aria-hidden="true">${getMapCellIcon(cell.label)}</span><span>${escapeHtml(cell.label)}</span>${isP ? `<span class="player-token">Bolang</span>` : ""}${isG && !isP ? `<span class="tag tag-green" style="font-size:0.58rem;padding:1px 4px;">Tujuan</span>` : ""}</div>`;
                    })
                    .join("")
                )
                .join("")}
            </div>
          </div>

          <div class="map-area-brief">
            <p class="map-brief-text">${escapeHtml(m.brief)}</p>
          </div>

          <div class="map-area-controls">
            <div class="info-box map-status-box" role="status"><strong>Langkah ${state.mapSteps}:</strong> ${escapeHtml(state.mapMsg)}</div>
            <div class="dpad" aria-label="Kontrol arah mata angin">
              <button type="button" class="dpad-btn dpad-u" data-move="U" aria-label="Gerak ke Utara">Utara</button>
              <button type="button" class="dpad-btn dpad-b" data-move="B" aria-label="Gerak ke Barat">Barat</button>
              <div class="dpad-c" aria-hidden="true">Arah</div>
              <button type="button" class="dpad-btn dpad-t" data-move="T" aria-label="Gerak ke Timur">Timur</button>
              <button type="button" class="dpad-btn dpad-s" data-move="S" aria-label="Gerak ke Selatan">Selatan</button>
            </div>
            <div class="hud-group map-action-row">
              <button type="button" class="btn btn-parchment btn-small" id="map-reset-btn">Ulangi</button>
              <button type="button" class="btn btn-green btn-small" id="map-next-btn">Ganti Misi (${((state.mapMissionIdx + 1) % 3) + 1}/3)</button>
            </div>
          </div>
        </div>
      `;
    } else if (state.gameTab === "sort") {
      const total = DATA.games.kenampakanCards.length;
      const card = DATA.games.kenampakanCards[state.sortIndex];
      const artKey = getSortCardArtKey(card.nama);
      boardHtml = state.sortDone
        ? `<div class="result-banner"><div class="result-score-ring"><span class="result-score-num">${state.sortScore}/${total}</span><small>Benar</small></div><div><h2>Pilah Kenampakan Selesai!</h2><p>Skor: <strong>${state.sortScore} dari ${total}</strong>.</p><button type="button" class="btn btn-green btn-small" id="sort-replay-btn">Mainkan Lagi</button></div></div>`
        : `
          <div class="quiz-meta"><span>Kartu ${state.sortIndex + 1} dari ${total}</span><span>Skor: ${state.sortScore}</span></div>
          <div class="sort-card-box">
            ${cartoonArt(artKey, 66)}
            <div class="sort-card-title">${escapeHtml(card.nama)}</div>
            <p style="margin:0; font-size:0.88rem; color:var(--ink-secondary);">Termasuk kategori mana? (Bisa tekan 1, 2, atau 3)</p>
          </div>
          <div class="sort-bins">
            <button type="button" class="sort-bin-btn" data-sort-pick="daratan" ${state.sortFeedback ? "disabled" : ""}><span>1. Alam: Daratan</span><span class="sort-bin-sub">Gunung, bukit, pantai</span></button>
            <button type="button" class="sort-bin-btn" data-sort-pick="perairan" ${state.sortFeedback ? "disabled" : ""}><span>2. Alam: Perairan</span><span class="sort-bin-sub">Sungai, danau, laut</span></button>
            <button type="button" class="sort-bin-btn" data-sort-pick="buatan" ${state.sortFeedback ? "disabled" : ""}><span>3. Buatan Manusia</span><span class="sort-bin-sub">Jembatan, waduk, jalan</span></button>
          </div>
          ${
            state.sortFeedback
              ? `<div class="feedback-box ${state.sortFeedback.ok ? "is-correct" : "is-wrong"}" role="status"><strong>${state.sortFeedback.ok ? "Tepat sekali!" : "Belum tepat."}</strong> ${escapeHtml(state.sortFeedback.text)}</div>
                 <div class="quiz-footer"><span></span><button type="button" class="btn btn-green" id="sort-next-btn">${state.sortIndex + 1 < total ? "Kartu Berikutnya" : "Lihat Skor"}</button></div>`
              : ""
          }
        `;
    } else if (state.gameTab === "ladder") {
      boardHtml = `
        <h2>Susun dari Terbesar (1) ke Terkecil (6)</h2>
        <div class="ladder-list">
          ${state.ladderItems
            .map((item, idx) => {
              const exp = DATA.games.wilayahOrder.findIndex((w) => w.id === item.id);
              const ok = exp === idx;
              const cls = state.ladderChecked ? (ok ? "is-correct" : "is-wrong") : "";
              return `
                <div class="ladder-row ${cls}">
                  <div class="ladder-left">
                    <span class="ladder-rank">${idx + 1}</span>
                    <div><strong>${escapeHtml(item.nama)}</strong><div style="font-size:0.82rem; color:var(--ink-secondary);">${escapeHtml(item.pemimpin)} ${state.ladderChecked ? (ok ? "| Tepat" : `| Seharusnya no. ${exp + 1}`) : ""}</div></div>
                  </div>
                  <div class="ladder-controls">
                    <button type="button" class="ladder-move" data-ladder-up="${idx}" ${idx === 0 ? "disabled" : ""} aria-label="Pindah ${escapeHtml(item.nama)} ke atas">Naik</button>
                    <button type="button" class="ladder-move" data-ladder-down="${idx}" ${idx === 5 ? "disabled" : ""} aria-label="Pindah ${escapeHtml(item.nama)} ke bawah">Turun</button>
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
        ${state.ladderChecked ? `<div class="feedback-box ${state.ladderScore === 6 ? "is-correct" : "is-wrong"}" role="status">${state.ladderScore === 6 ? "<strong>Sempurna (6/6)!</strong> Semua urutan tepat!" : `<strong>Skor sementara: ${state.ladderScore}/6 tepat.</strong> Coba perbaiki yang merah!`}</div>` : ""}
        <div class="hud-group" style="margin-top: 14px;">
          <button type="button" class="btn btn-green" id="ladder-check-btn">Periksa Urutan</button>
          <button type="button" class="btn btn-parchment btn-small" id="ladder-reset-btn">Acak Ulang</button>
        </div>
      `;
    } else {
      const total = DATA.games.roleCases.length;
      const item = DATA.games.roleCases[state.roleIndex];
      const answered = state.roleSelected !== null;
      boardHtml = state.roleDone
        ? `<div class="result-banner"><div class="result-score-ring"><span class="result-score-num">${state.roleScore}/${total}</span><small>Tepat</small></div><div><h2>Siapa yang Bertugas Selesai!</h2><p>Kamu tepat pada <strong>${state.roleScore} dari ${total}</strong> situasi.</p><button type="button" class="btn btn-green btn-small" id="role-replay-btn">Mainkan Lagi</button></div></div>`
        : `
          <div class="quiz-meta"><span>Situasi ${state.roleIndex + 1} dari ${total}</span><span>Skor: ${state.roleScore}</span></div>
          <div class="info-box" style="margin-bottom: 14px;"><h4>Kasus di Masyarakat</h4><p style="margin:0; font-size:1rem;">${escapeHtml(item.kasus)}</p></div>
          <div class="option-list">
            ${item.pilihan
              .map((opt, idx) => {
                let cls = "";
                if (answered) {
                  if (idx === item.answer) cls = "is-correct";
                  else if (idx === state.roleSelected) cls = "is-wrong";
                }
                return `<button type="button" class="option-btn ${cls}" data-role-opt="${idx}" ${answered ? "disabled" : ""}><span class="option-letter">${idx + 1}</span><span>${escapeHtml(opt)}</span></button>`;
              })
              .join("")}
          </div>
          ${
            answered
              ? `<div class="feedback-box ${state.roleSelected === item.answer ? "is-correct" : "is-wrong"}" role="status"><strong>${state.roleSelected === item.answer ? "Tepat!" : "Belum Tepat."}</strong> ${escapeHtml(item.explain)}</div>
                 <div class="quiz-footer"><span></span><button type="button" class="btn btn-green" id="role-next-btn">${state.roleIndex + 1 < total ? "Situasi Berikutnya" : "Lihat Skor"}</button></div>`
              : ""
          }
        `;
    }

    return `
      ${renderHud(true, "menu", "MENU")}
      ${renderHeaderSign("GAMES SERU BOLANG", "4 Misi Bermain Sambil Belajar!")}

      <div class="slide-dots" role="tablist" aria-label="Pilih game">
        <button type="button" role="tab" aria-selected="${state.gameTab === "map"}" class="slide-dot-btn ${state.gameTab === "map" ? "is-active" : ""}" data-game-tab="map">1. Cari Jalan</button>
        <button type="button" role="tab" aria-selected="${state.gameTab === "sort"}" class="slide-dot-btn ${state.gameTab === "sort" ? "is-active" : ""}" data-game-tab="sort">2. Pilah Kenampakan</button>
        <button type="button" role="tab" aria-selected="${state.gameTab === "ladder"}" class="slide-dot-btn ${state.gameTab === "ladder" ? "is-active" : ""}" data-game-tab="ladder">3. Susun Wilayah</button>
        <button type="button" role="tab" aria-selected="${state.gameTab === "role"}" class="slide-dot-btn ${state.gameTab === "role" ? "is-active" : ""}" data-game-tab="role">4. Siapa Bertugas?</button>
      </div>

      <section class="wood-board"><div class="parchment-inner">${boardHtml}</div></section>
    `;
  }

  function bindGamesEvents() {
    document.querySelectorAll("[data-game-tab]").forEach((btn) => {
      btn.addEventListener("click", () => { stopNarration(false); playTone("nav"); state.gameTab = btn.getAttribute("data-game-tab"); renderCurrentView(); });
    });
    document.querySelectorAll("[data-move]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = btn.getAttribute("data-move");
        if (d === "U") moveMapPlayer(-1, 0, "Utara");
        if (d === "S") moveMapPlayer(1, 0, "Selatan");
        if (d === "B") moveMapPlayer(0, -1, "Barat");
        if (d === "T") moveMapPlayer(0, 1, "Timur");
      });
    });
    document.querySelectorAll("[data-map-cell]").forEach((cellEl) => {
      cellEl.addEventListener("click", () => {
        if (state.mapDone) return;
        const r = Number(cellEl.getAttribute("data-r"));
        const c = Number(cellEl.getAttribute("data-c"));
        const dr = r - state.mapPos.r;
        const dc = c - state.mapPos.c;
        if (Math.abs(dr) + Math.abs(dc) !== 1) return;
        if (dr === -1) moveMapPlayer(-1, 0, "Utara");
        else if (dr === 1) moveMapPlayer(1, 0, "Selatan");
        else if (dc === -1) moveMapPlayer(0, -1, "Barat");
        else if (dc === 1) moveMapPlayer(0, 1, "Timur");
      });
    });
    const mr = document.getElementById("map-reset-btn");
    if (mr) mr.addEventListener("click", () => { initMapMission(state.mapMissionIdx); renderCurrentView(); });
    const mn = document.getElementById("map-next-btn");
    if (mn) mn.addEventListener("click", () => { playTone("nav"); initMapMission((state.mapMissionIdx + 1) % DATA.games.mapMissions.length); renderCurrentView(); });

    document.querySelectorAll("[data-sort-pick]").forEach((btn) => {
      btn.addEventListener("click", () => handleSortPick(btn.getAttribute("data-sort-pick")));
    });
    const sn = document.getElementById("sort-next-btn");
    if (sn) {
      sn.addEventListener("click", () => {
        if (state.sortIndex + 1 < DATA.games.kenampakanCards.length) { state.sortIndex += 1; state.sortFeedback = null; playTone("nav"); }
        else { state.sortDone = true; markProgress("gameSort"); playTone("win"); }
        renderCurrentView();
      });
    }
    const sr = document.getElementById("sort-replay-btn");
    if (sr) sr.addEventListener("click", () => { state.sortIndex = 0; state.sortScore = 0; state.sortFeedback = null; state.sortDone = false; renderCurrentView(); });

    document.querySelectorAll("[data-ladder-up]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.getAttribute("data-ladder-up"));
        if (i <= 0) return;
        const arr = [...state.ladderItems];
        [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
        state.ladderItems = arr;
        state.ladderChecked = false;
        playTone("step");
        renderCurrentView();
      });
    });
    document.querySelectorAll("[data-ladder-down]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.getAttribute("data-ladder-down"));
        if (i >= state.ladderItems.length - 1) return;
        const arr = [...state.ladderItems];
        [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
        state.ladderItems = arr;
        state.ladderChecked = false;
        playTone("step");
        renderCurrentView();
      });
    });
    const lc = document.getElementById("ladder-check-btn");
    if (lc) {
      lc.addEventListener("click", () => {
        let ok = 0;
        state.ladderItems.forEach((it, idx) => { if (DATA.games.wilayahOrder[idx].id === it.id) ok += 1; });
        state.ladderChecked = true;
        state.ladderScore = ok;
        if (ok === 6) { markProgress("gameLadder"); playTone("win"); } else playTone("wrong");
        renderCurrentView();
      });
    }
    const lr = document.getElementById("ladder-reset-btn");
    if (lr) lr.addEventListener("click", () => { resetLadderGame(); renderCurrentView(); });

    document.querySelectorAll("[data-role-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.roleSelected !== null) return;
        const idx = Number(btn.getAttribute("data-role-opt"));
        const item = DATA.games.roleCases[state.roleIndex];
        state.roleSelected = idx;
        if (idx === item.answer) { state.roleScore += 1; playTone("correct"); } else playTone("wrong");
        renderCurrentView();
      });
    });
    const rn = document.getElementById("role-next-btn");
    if (rn) {
      rn.addEventListener("click", () => {
        if (state.roleIndex + 1 < DATA.games.roleCases.length) { state.roleIndex += 1; state.roleSelected = null; playTone("nav"); }
        else { state.roleDone = true; markProgress("gameRole"); playTone("win"); }
        renderCurrentView();
      });
    }
    const rr = document.getElementById("role-replay-btn");
    if (rr) rr.addEventListener("click", () => { state.roleIndex = 0; state.roleScore = 0; state.roleSelected = null; state.roleDone = false; renderCurrentView(); });
  }

  function handleSortPick(pick) {
    if (state.sortFeedback || state.sortDone) return;
    const card = DATA.games.kenampakanCards[state.sortIndex];
    const ok = card.kategori === pick;
    if (ok) { state.sortScore += 1; playTone("correct"); } else playTone("wrong");
    state.sortFeedback = { ok, text: card.info };
    renderCurrentView();
  }

  // 9. PROFIL KITA
  function getActiveProfile() {
    const saved = safeGetStorage(STORAGE_KEYS.profile, null);
    return saved && Array.isArray(saved.members) ? { ...DATA.defaultProfile, ...saved } : DATA.defaultProfile;
  }

  function getInitials(name, fallbackIdx) {
    if (!name || name.startsWith("[")) return `A${fallbackIdx}`;
    const parts = name.trim().split(/\s+/).slice(0, 2);
    return parts.map((p) => p[0].toUpperCase()).join("") || `A${fallbackIdx}`;
  }

  function renderProfileView() {
    const p = getActiveProfile();
    return `
      ${renderHud(true, "menu", "MENU")}
      ${renderHeaderSign("PROFIL KITA", `${p.kelompok} | ${p.kelas}`)}

      <section class="profil-top-grid" aria-label="Identitas Kelompok 1 PGMI 7A">
        <div class="wood-board">
          <div class="parchment-inner">
            <h2 style="color:var(--brick);">Identitas Penyusun</h2>
            <ul class="profil-bullet-list">
              <li><span class="profil-dot" aria-hidden="true"></span><span><strong>Kelompok:</strong> ${escapeHtml(p.kelompok)} (${escapeHtml(p.kelas)})</span></li>
              <li><span class="profil-dot" aria-hidden="true"></span><span><strong>Media:</strong> ${escapeHtml(p.tema)}</span></li>
              <li><span class="profil-dot" aria-hidden="true"></span><span><strong>Mapel:</strong> ${escapeHtml(p.mapel)}</span></li>
              <li><span class="profil-dot" aria-hidden="true"></span><span><strong>Kampus:</strong> ${escapeHtml(p.kampus)}</span></li>
              <li><span class="profil-dot" aria-hidden="true"></span><span><strong>Mata Kuliah:</strong> ${escapeHtml(p.matkul)}</span></li>
              <li><span class="profil-dot" aria-hidden="true"></span><span><strong>Dosen:</strong> ${escapeHtml(p.dosen)}</span></li>
            </ul>
            <button type="button" class="btn btn-brick btn-small" id="open-profile-modal-btn">Isi Nama Anggota Sementara</button>
          </div>
        </div>

        <figure class="mascot-card">
          <img src="assets/bolang-chibi-girl.svg" alt="Slot foto kelompok penyusun PGMI 7A">
        </figure>
      </section>

      <div class="member-grid" aria-label="Daftar anggota kelompok">
        ${p.members
          .map((m, idx) => {
            const ph = !m.nama || m.nama.startsWith("[");
            return `
              <article class="member-card ${ph ? "is-placeholder" : ""}">
                <div class="member-avatar" aria-hidden="true">${escapeHtml(getInitials(m.nama, idx + 1))}</div>
                <div>
                  <h3 class="member-name">${escapeHtml(m.nama)}</h3>
                  <p class="member-nim">NIM: ${escapeHtml(m.nim)}</p>
                  <p class="member-role">${escapeHtml(m.peran)}</p>
                </div>
              </article>
            `;
          })
          .join("")}
      </div>
    `;
  }

  function bindProfileEvents() {
    const openBtn = document.getElementById("open-profile-modal-btn");
    if (openBtn) openBtn.addEventListener("click", openProfileModal);
  }

  function openProfileModal() {
    const backdrop = document.getElementById("profile-modal-backdrop");
    const container = document.getElementById("edit-members-container");
    const errEl = document.getElementById("profile-form-error");
    if (!backdrop || !container) return;
    lastFocusedBeforeModal = document.activeElement;
    const p = getActiveProfile();
    document.getElementById("edit-kampus").value = p.kampus.startsWith("[") ? "" : p.kampus;
    document.getElementById("edit-dosen").value = p.dosen.startsWith("[") ? "" : p.dosen;
    document.getElementById("edit-matkul").value = p.matkul.startsWith("[") ? "" : p.matkul;
    if (errEl) errEl.hidden = true;
    container.innerHTML = p.members
      .map(
        (m, i) => `
          <div class="edit-member-row">
            <input type="text" class="field-input" name="nama_${i}" value="${escapeHtml(m.nama.startsWith("[") ? "" : m.nama)}" placeholder="Nama Anggota ${i + 1}" aria-label="Nama Anggota ${i + 1}">
            <input type="text" class="field-input" name="nim_${i}" value="${escapeHtml(m.nim.startsWith("[") ? "" : m.nim)}" placeholder="NIM" aria-label="NIM Anggota ${i + 1}">
            <input type="text" class="field-input" name="peran_${i}" value="${escapeHtml(m.peran)}" placeholder="Peran" aria-label="Peran Anggota ${i + 1}">
          </div>
        `
      )
      .join("");
    backdrop.hidden = false;
    document.getElementById("edit-kampus").focus();
  }

  function closeProfileModal() {
    const backdrop = document.getElementById("profile-modal-backdrop");
    if (!backdrop || backdrop.hidden) return;
    backdrop.hidden = true;
    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === "function") lastFocusedBeforeModal.focus();
  }

  function bindGlobalListeners() {
    document.addEventListener("click", (e) => {
      const navLink = e.target.closest("[data-nav]");
      if (navLink) {
        e.preventDefault();
        playTone("nav");
        navigateTo(navLink.getAttribute("data-nav"));
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { stopBgm(); stopNarration(false); }
      else if (state.bgmEnabled) startBgm();
    });

    window.addEventListener("hashchange", () => {
      const next = getRouteFromHash();
      if (next !== state.route) navigateTo(next, false);
    });

    const drawerClose = document.getElementById("drawer-close");
    const drawerBackdrop = document.getElementById("drawer-backdrop");
    if (drawerClose) drawerClose.addEventListener("click", () => closeDrawer(true));
    if (drawerBackdrop) drawerBackdrop.addEventListener("click", () => closeDrawer(true));

    const modalClose = document.getElementById("profile-modal-close");
    const modalBackdrop = document.getElementById("profile-modal-backdrop");
    if (modalClose) modalClose.addEventListener("click", closeProfileModal);
    if (modalBackdrop) modalBackdrop.addEventListener("click", (e) => { if (e.target === modalBackdrop) closeProfileModal(); });

    const profileReset = document.getElementById("profile-reset-btn");
    if (profileReset) {
      profileReset.addEventListener("click", () => {
        try { localStorage.removeItem(STORAGE_KEYS.profile); } catch { /* Abaikan */ }
        closeProfileModal();
        renderCurrentView();
      });
    }

    const profileForm = document.getElementById("profile-editor-form");
    if (profileForm) {
      profileForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(profileForm);
        const kampus = document.getElementById("edit-kampus").value.trim() || DATA.defaultProfile.kampus;
        const dosen = document.getElementById("edit-dosen").value.trim() || DATA.defaultProfile.dosen;
        const matkul = document.getElementById("edit-matkul").value.trim() || DATA.defaultProfile.matkul;
        const members = DATA.defaultProfile.members.map((def, i) => ({
          id: def.id,
          nama: String(fd.get(`nama_${i}`) || "").trim() || def.nama,
          nim: String(fd.get(`nim_${i}`) || "").trim() || def.nim,
          peran: String(fd.get(`peran_${i}`) || "").trim() || def.peran
        }));
        safeSetStorage(STORAGE_KEYS.profile, { kampus, dosen, matkul, members });
        playTone("correct");
        closeProfileModal();
        renderCurrentView();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { closeDrawer(true); closeProfileModal(); return; }
      if (state.route !== "games") return;
      const tag = document.activeElement ? document.activeElement.tagName : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (state.gameTab === "map" && !state.mapDone) {
        if (e.key === "ArrowUp") { e.preventDefault(); moveMapPlayer(-1, 0, "Utara"); }
        else if (e.key === "ArrowDown") { e.preventDefault(); moveMapPlayer(1, 0, "Selatan"); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); moveMapPlayer(0, -1, "Barat"); }
        else if (e.key === "ArrowRight") { e.preventDefault(); moveMapPlayer(0, 1, "Timur"); }
      } else if (state.gameTab === "sort" && !state.sortFeedback && !state.sortDone) {
        if (e.key === "1") handleSortPick("daratan");
        if (e.key === "2") handleSortPick("perairan");
        if (e.key === "3") handleSortPick("buatan");
      }
    });
  }

  function init() {
    loadInitialState();
    bindGlobalListeners();
    navigateTo(getRouteFromHash(), false);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
