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
    cpFilter: "all",
    tpTab: "bab5",
    bab5Topic: "a",
    bab5Room: "tamu",
    bab5Compass: "U",
    bab5FeatureFilter: "all",
    bab6Topic: "a",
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
        audioCtx
          .resume()
          .then(() => fn(audioCtx))
          .catch(() => {});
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
      const duckFactor = state.isSpeaking ? 0.35 : 1;
      const melFreq = BGM_MELODY[bgmStep % BGM_MELODY.length];
      if (melFreq) {
        scheduleEnvelopeNote(ctx, melFreq, now, 0.28, "sine", 0.055 * duckFactor);
        scheduleEnvelopeNote(ctx, melFreq * 2, now, 0.14, "triangle", 0.015 * duckFactor);
      }
      if (bgmStep % 4 === 0) {
        const bassFreq = BGM_BASS[Math.floor((bgmStep % 16) / 4)];
        scheduleEnvelopeNote(ctx, bassFreq, now, 0.55, "triangle", 0.04 * duckFactor);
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

  function stopNarration(shouldRender = false) {
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Abaikan bila speechSynthesis sedang tidak aktif.
      }
    }
    if (state.isSpeaking) {
      state.isSpeaking = false;
      if (shouldRender) renderCurrentView();
    }
  }

  function getCurrentNarrationText() {
    switch (state.route) {
      case "cover":
        return "Halo, aku Bolang! Selamat datang di media pembelajaran interaktif IPAS kelas 3 SD dan MI. Ayo mulai petualangan untuk mempelajari denah, kenampakan alam dan buatan pada Bab 5, serta pemerintahan daerah pada Bab 6.";
      case "menu":
        return "Ini adalah Menu Utama Petualangan Bolang. Pilih salah satu dari delapan pos belajar: Capaian Pembelajaran, Tujuan Pembelajaran tiap bab, Materi Bab 5, Materi Bab 6, Kuis Digital, Ruang Diskusi, Games Edukasi, dan Profil Kita.";
      case "cp":
        return `Capaian Pembelajaran IPAS Fase B. ${DATA.cp.ringkasan} Terdapat dua elemen utama, yaitu Pemahaman IPAS dan enam tahap Keterampilan Proses.`;
      case "tp": {
        const bab = state.tpTab === "bab6" ? DATA.tp.bab6 : DATA.tp.bab5;
        return `Tujuan Pembelajaran ${bab.judul}. ${bab.tpBuku.join(" ")}`;
      }
      case "bab5": {
        if (state.bab5Topic === "a") {
          return "Bab 5 Topik A, Denah Rumahku. Denah adalah gambar yang menunjukkan letak suatu tempat atau susunan suatu bangunan dalam ukuran lebih kecil dari aslinya. Komponen denah terdiri atas judul, nama tempat, gambaran lokasi, dan arah mata angin. Coba klik ruangan pada denah rumah di bawah untuk melihat fungsinya.";
        }
        if (state.bab5Topic === "b") {
          return "Bab 5 Topik B, Denah Tempat Tinggalku dan Arah Mata Angin. Empat arah mata angin utama adalah Utara, Selatan, Barat, dan Timur. Matahari terbit dari arah Timur dan terbenam di arah Barat. Jika berdiri menghadap Utara, sebelah kanan adalah Timur dan sebelah kiri adalah Barat.";
        }
        if (state.bab5Topic === "c") {
          return "Bab 5 Topik C, Kenampakan Alam dan Kenampakan Buatan. Kenampakan alam terbentuk secara alami, meliputi daratan seperti gunung, bukit, lembah, tanjung, dan pantai, serta perairan seperti sungai, danau, rawa, laut, teluk, dan selat. Kenampakan buatan dibangun manusia, seperti rumah, sekolah, jembatan, waduk, dan jalan raya.";
        }
        return "Bab 5 Topik D, Contoh Penggunaan Denah, Aktivitas Belajar, dan Coba Pahami. Denah membantu kita menemukan lokasi di rumah, sekolah, lingkungan sekitar, maupun tempat wisata tanpa tersesat.";
      }
      case "bab6": {
        if (state.bab6Topic === "a") {
          return "Bab 6 Topik A, Kota atau Kabupaten Tempat Aku Tinggal. Setiap daerah memiliki lambang daerah yang mencerminkan ciri khasnya. Kota dipimpin oleh Wali Kota, sedangkan kabupaten dipimpin oleh Bupati. Kepala desa dipilih langsung warga melalui Pilkades, sedangkan lurah ditunjuk oleh bupati atau wali kota.";
        }
        if (state.bab6Topic === "b") {
          return "Bab 6 Topik B, Pemerintahan di Daerahku. Urutan tingkatan wilayah dari terbesar hingga terkecil adalah Provinsi, Kota atau Kabupaten, Kecamatan, Kelurahan atau Desa, Rukun Warga atau RW, dan Rukun Tetangga atau RT. Coba klik setiap tingkatan untuk mengenal pemimpinnya.";
        }
        if (state.bab6Topic === "c") {
          return "Bab 6 Topik C, Mengenal Tugas Pemimpin di Daerahku. Ketua RT dan RW menjadi sarana komunikasi dua arah warga dengan kelurahan atau desa. Lurah dan Kepala Desa melakukan pemberdayaan masyarakat. Camat mengoordinasikannya di tingkat kecamatan. Bupati dan Wali Kota melindungi masyarakat serta menyelenggarakan layanan pendidikan dan kesehatan.";
        }
        return "Bab 6 Topik D, Kartu Istilah Penting, Proyek Mini Wilayah Tempat Aku Tinggal, dan Rangkuman Bab 6. Ketuk kartu istilah untuk membuka arti lambang, logo, hierarki, aspirasi, Pilkada, dan Pilkades.";
      }
      case "kuis": {
        if (state.quizFinished) {
          return `Misi kuis selesai! Kamu menjawab benar ${state.quizScore} dari ${state.quizQuestions.length} soal.`;
        }
        const q = state.quizQuestions[state.quizIndex];
        if (!q) return "Kuis Digital Petualangan Bolang.";
        return `Soal ${state.quizIndex + 1}. ${q.q} Pilihan A: ${q.options[0]}. Pilihan B: ${q.options[1]}. Pilihan C: ${q.options[2]}. Pilihan D: ${q.options[3]}.`;
      }
      case "diskusi": {
        const prompt = DATA.discussionPrompts.find((p) => p.id === state.discussionTopic) || DATA.discussionPrompts[0];
        return `Ruang Diskusi Kelas. Topik terpilih: ${prompt.title}. ${prompt.prompt}`;
      }
      case "games": {
        if (state.gameTab === "map") {
          const m = DATA.games.mapMissions[state.mapMissionIdx];
          return `Games Edukasi, Misi Cari Jalan. ${m.title}. ${m.brief}`;
        }
        if (state.gameTab === "sort") {
          const c = DATA.games.kenampakanCards[state.sortIndex];
          return state.sortDone
            ? `Permainan Pilah Kenampakan selesai dengan skor ${state.sortScore}.`
            : `Permainan Pilah Kenampakan. Termasuk kategori manakah ${c.nama}? Pilih Alam Daratan, Alam Perairan, atau Kenampakan Buatan.`;
        }
        if (state.gameTab === "ladder") {
          return "Permainan Susun Wilayah. Gunakan tombol Naik dan Turun untuk menyusun urutan wilayah dari nomor satu yang terbesar, yaitu Provinsi, sampai nomor enam yang terkecil, yaitu RT.";
        }
        const r = DATA.games.roleCases[state.roleIndex];
        return state.roleDone
          ? `Permainan Siapa yang Bertugas selesai dengan skor ${state.roleScore}.`
          : `Permainan Siapa yang Bertugas. ${r.kasus} Siapakah pemimpin yang paling tepat bertugas?`;
      }
      case "profil":
        return "Profil Kita. Media pembelajaran interaktif Petualangan Bolang IPAS Kelas 3 ini disusun oleh Kelompok 1, Kelas PGMI 7A.";
      default:
        return "Petualangan Bolang, Media Pembelajaran IPAS Kelas 3 SD dan MI.";
    }
  }

  function toggleNarration() {
    if (!("speechSynthesis" in window) || typeof window.SpeechSynthesisUtterance === "undefined") {
      state.audioNotice = "Browser ini belum mendukung fitur baca suara otomatis. Kamu tetap dapat menggunakan efek suara dan musik latar.";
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
      const text = getCurrentNarrationText();
      const utter = new window.SpeechSynthesisUtterance(text);
      utter.lang = "id-ID";
      utter.rate = 0.96;
      utter.pitch = 1.04;
      const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      const idVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("id"));
      if (idVoice) utter.voice = idVoice;
      utter.onend = () => {
        state.isSpeaking = false;
        renderCurrentView();
      };
      utter.onerror = () => {
        state.isSpeaking = false;
        renderCurrentView();
      };
      state.isSpeaking = true;
      renderCurrentView();
      window.speechSynthesis.speak(utter);
    } catch {
      state.isSpeaking = false;
      state.audioNotice = "Tidak dapat memulai baca suara pada browser ini.";
      renderCurrentView();
    }
  }

  function loadInitialState() {
    const savedSound = safeGetStorage(STORAGE_KEYS.sound, true);
    state.soundEnabled = Boolean(savedSound);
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
    const milestones = [
      state.progress.bab5,
      state.progress.bab6,
      state.progress.kuis,
      state.progress.gameMap,
      state.progress.gameSort || state.progress.gameLadder,
      state.progress.gameRole
    ];
    const done = milestones.filter(Boolean).length;
    const total = milestones.length;
    return { done, total, pct: Math.round((done / total) * 100) };
  }

  function updateProgressIndicators() {
    const summary = getProgressSummary();
    const drawerText = document.getElementById("drawer-progress-text");
    if (drawerText) {
      drawerText.textContent = `Progres belajar: ${summary.done} dari ${summary.total} misi selesai`;
    }
  }

  function renderSoundButtonHtml() {
    const iconSvg = state.soundEnabled
      ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.2a9.5 9.5 0 0 1 0 13.6"/></svg>`
      : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`;
    return `
      <button type="button" class="hud-btn" id="sound-toggle" aria-pressed="${state.soundEnabled}" aria-label="${state.soundEnabled ? "Matikan efek suara" : "Aktifkan efek suara"}">
        ${iconSvg}
        <span>${state.soundEnabled ? "Efek Suara: Aktif" : "Efek Suara: Mati"}</span>
      </button>
    `;
  }

  function renderBgmButtonHtml() {
    return `
      <button type="button" class="hud-btn" id="bgm-toggle" aria-pressed="${state.bgmEnabled}" aria-label="${state.bgmEnabled ? "Matikan musik latar" : "Putar musik latar petualangan"}">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M9 18V5l12-2v13"/>
          <circle cx="6" cy="18" r="3"/>
          <circle cx="18" cy="16" r="3"/>
        </svg>
        <span>${state.bgmEnabled ? "Musik: Aktif" : "Musik: Mati"}</span>
      </button>
    `;
  }

  function renderReadButtonHtml() {
    return `
      <button type="button" class="hud-btn hud-btn--speaking" id="read-toggle" aria-pressed="${state.isSpeaking}" aria-label="${state.isSpeaking ? "Hentikan narasi suara" : "Bacakan halaman ini dengan suara"}">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          ${
            state.isSpeaking
              ? `<rect x="6" y="6" width="12" height="12" rx="2"/>`
              : `<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/>`
          }
        </svg>
        <span>${state.isSpeaking ? "Hentikan Bacaan" : "Bacakan"}</span>
      </button>
    `;
  }

  function renderAudioNoticeHtml() {
    return state.audioNotice ? `<p class="audio-notice" role="status">${escapeHtml(state.audioNotice)}</p>` : "";
  }

  function renderMenuDrawerBtnHtml() {
    return `
      <button type="button" class="hud-btn" id="menu-toggle" aria-expanded="false" aria-controls="mobile-drawer">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
          <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
        </svg>
        <span>Peta Menu</span>
      </button>
    `;
  }

  function renderHomeIconBtnHtml() {
    return `
      <a href="#cover" class="home-icon-btn" data-nav="cover" aria-label="Kembali ke Halaman Cover">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
          <path d="M12 3L2 11h3v9h5v-6h4v6h5v-9h3L12 3z"/>
        </svg>
      </a>
    `;
  }

  function renderWoodBackBtnHtml(target = "menu", label = "KEMBALI") {
    return `
      <a href="#${target}" class="wood-back-btn" data-nav="${target}">
        <span class="wood-leaf" aria-hidden="true">
          <svg viewBox="0 0 20 20" width="16" height="16" fill="none">
            <path d="M13 4L7 10L13 16" stroke="#FFF7DB" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>
        <span>${escapeHtml(label)}</span>
        <span class="wood-leaf" aria-hidden="true">
          <svg viewBox="0 0 20 20" width="16" height="16" fill="none">
            <path d="M4 15C5 8 11 4 17 4C16 11 12 16 4 15Z" fill="#63AE34" stroke="#2D6A3E" stroke-width="1.4"/>
          </svg>
        </span>
      </a>
    `;
  }

  function renderBuntingSvg() {
    return `
      <svg viewBox="0 0 1100 32" class="bunting-strip" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 3 Q550 14 1100 3" fill="none" stroke="#7A4420" stroke-width="2"/>
        <polygon points="20,4 58,5 39,27" fill="#B83B1A"/>
        <polygon points="88,6 126,7 107,28" fill="#FFA800"/>
        <polygon points="156,7 194,8 175,29" fill="#2D6A3E"/>
        <polygon points="224,8 262,9 243,30" fill="#1E5CA8"/>
        <polygon points="292,9 330,9 311,30" fill="#B83B1A"/>
        <polygon points="360,9 398,10 379,31" fill="#FFA800"/>
        <polygon points="428,10 466,10 447,31" fill="#2D6A3E"/>
        <polygon points="496,10 534,10 515,31" fill="#1E5CA8"/>
        <polygon points="564,10 602,10 583,31" fill="#B83B1A"/>
        <polygon points="632,10 670,9 651,31" fill="#FFA800"/>
        <polygon points="700,9 738,9 719,30" fill="#2D6A3E"/>
        <polygon points="768,9 806,8 787,30" fill="#1E5CA8"/>
        <polygon points="836,8 874,7 855,29" fill="#B83B1A"/>
        <polygon points="904,7 942,6 923,28" fill="#FFA800"/>
        <polygon points="972,5 1010,4 991,27" fill="#2D6A3E"/>
        <polygon points="1040,4 1078,3 1059,25" fill="#1E5CA8"/>
      </svg>
    `;
  }

  function renderSubpageHud(backTarget = "menu", backLabel = "KEMBALI") {
    return `
      <header class="hud-bar">
        <div class="hud-group">
          ${renderHomeIconBtnHtml()}
          ${renderMenuDrawerBtnHtml()}
          ${renderSoundButtonHtml()}
          ${renderBgmButtonHtml()}
          ${renderReadButtonHtml()}
        </div>
        ${renderWoodBackBtnHtml(backTarget, backLabel)}
      </header>
      ${renderAudioNoticeHtml()}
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
    if (window.location.hash !== `#${target}`) {
      window.location.hash = target;
    }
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
      const isActive = el.getAttribute("data-nav") === route;
      el.classList.toggle("is-active", isActive);
      if (isActive) {
        el.setAttribute("aria-current", "page");
      } else {
        el.removeAttribute("aria-current");
      }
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
    if (restoreFocus && lastDrawerTrigger && document.contains(lastDrawerTrigger)) {
      lastDrawerTrigger.focus();
    }
  }

  function renderCurrentView() {
    const root = document.getElementById("view-root");
    if (!root) return;
    switch (state.route) {
      case "menu":
        root.innerHTML = renderMenuView();
        break;
      case "cp":
        root.innerHTML = renderCpView();
        bindCpEvents();
        break;
      case "tp":
        root.innerHTML = renderTpView();
        bindTpEvents();
        break;
      case "bab5":
        root.innerHTML = renderBab5View();
        bindBab5Events();
        break;
      case "bab6":
        root.innerHTML = renderBab6View();
        bindBab6Events();
        break;
      case "kuis":
        root.innerHTML = renderQuizView();
        bindQuizEvents();
        break;
      case "diskusi":
        root.innerHTML = renderDiscussionView();
        bindDiscussionEvents();
        break;
      case "games":
        root.innerHTML = renderGamesView();
        bindGamesEvents();
        break;
      case "profil":
        root.innerHTML = renderProfileView();
        bindProfileEvents();
        break;
      default:
        root.innerHTML = renderCoverView();
        break;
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
        if (state.bgmEnabled) {
          startBgm();
        } else {
          stopBgm();
        }
        renderCurrentView();
      });
    }
    const readBtn = document.getElementById("read-toggle");
    if (readBtn) {
      readBtn.addEventListener("click", toggleNarration);
    }
    const menuToggle = document.getElementById("menu-toggle");
    if (menuToggle) {
      menuToggle.addEventListener("click", () => {
        playTone("nav");
        openDrawer(menuToggle);
      });
    }
  }

  function renderCoverView() {
    const summary = getProgressSummary();
    return `
      <header class="hud-bar">
        <div class="hud-group">
          ${renderSoundButtonHtml()}
          ${renderBgmButtonHtml()}
          ${renderReadButtonHtml()}
          ${renderMenuDrawerBtnHtml()}
        </div>
        <div class="cover-profil-card">
          <div class="cover-profil-avatar" aria-hidden="true">K1</div>
          <div class="cover-profil-meta">
            <span class="cover-profil-title">Profil Kita (PGMI 7A)</span>
            <a href="#profil" class="cover-profil-btn" data-nav="profil">BUKA PROFIL</a>
          </div>
        </div>
      </header>
      ${renderAudioNoticeHtml()}

      <div class="wood-sign-wrap">
        <div class="wood-sign">
          <h1>PETUALANGAN BOLANG</h1>
          <p class="wood-sign-sub">Media Pembelajaran Interaktif Kelompok 1 PGMI 7A</p>
        </div>
        <span class="green-ribbon">IPAS KELAS III SD/MI</span>
      </div>

      <section class="cover-stage" aria-label="Halaman pembuka Petualangan Bolang">
        <div class="cover-bolang-card">
          <img src="assets/bolang-guide.jpg" alt="Karakter Bolang membawa kompas dan peta gulung untuk memandu belajar IPAS Kelas III">
        </div>

        <div class="cover-right-panel">
          <p class="cover-kicker">Siap Berpetualang Bersama Bolang?</p>
          <h2>Menjelajahi Lingkungan Sekitar dan Masyarakat Daerah</h2>
          <p class="cover-lead">Masuk ke Menu Utama untuk membuka 8 pos lengkap: CP, TP tiap bab, Materi Bab 5 (Denah dan Kenampakan Alam), Materi Bab 6 (Pemerintahan Daerah), Kuis Digital, Ruang Diskusi, 4 Games Edukasi, serta Profil Kelompok.</p>
          <div class="cover-actions">
            <a href="#menu" class="btn btn-start" data-nav="menu">MULAI PETUALANGAN</a>
          </div>
          <div class="progress-strip" aria-label="Kemajuan belajar kamu">
            <div class="progress-strip-head">
              <span>Progres Petualanganmu</span>
              <span>${summary.done} dari ${summary.total} misi selesai (${summary.pct}%)</span>
            </div>
            <div class="progress-track" role="progressbar" aria-valuenow="${summary.pct}" aria-valuemin="0" aria-valuemax="100">
              <div class="progress-fill" style="width: ${summary.pct}%"></div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function getMenuTileSvg(id) {
    switch (id) {
      case "cp":
        return `<svg viewBox="0 0 64 64" width="52" height="52" fill="none" aria-hidden="true"><rect x="10" y="10" width="44" height="44" rx="8" fill="#FFFDF7" stroke="#2D6A3E" stroke-width="3"/><line x1="18" y1="22" x2="46" y2="22" stroke="#B83B1A" stroke-width="3" stroke-linecap="round"/><line x1="18" y1="32" x2="42" y2="32" stroke="#2D6A3E" stroke-width="3" stroke-linecap="round"/><line x1="18" y1="42" x2="36" y2="42" stroke="#2D6A3E" stroke-width="3" stroke-linecap="round"/></svg>`;
      case "tp":
        return `<svg viewBox="0 0 64 64" width="52" height="52" fill="none" aria-hidden="true"><circle cx="32" cy="32" r="21" fill="#FFFDF7" stroke="#B83B1A" stroke-width="3"/><circle cx="32" cy="32" r="12" fill="#FCECE6" stroke="#B83B1A" stroke-width="2.5"/><circle cx="32" cy="32" r="4.5" fill="#2D6A3E"/><path d="M46 18L34 30" stroke="#1E2421" stroke-width="3" stroke-linecap="round"/></svg>`;
      case "bab5":
        return `<svg viewBox="0 0 64 64" width="52" height="52" fill="none" aria-hidden="true"><polygon points="8,16 24,10 40,16 56,10 56,48 40,54 24,48 8,54" fill="#E6F4E9" stroke="#2D6A3E" stroke-width="3" stroke-linejoin="round"/><line x1="24" y1="10" x2="24" y2="48" stroke="#2D6A3E" stroke-width="2.5"/><line x1="40" y1="16" x2="40" y2="54" stroke="#2D6A3E" stroke-width="2.5"/><circle cx="32" cy="31" r="7" fill="#FFA800" stroke="#7A4420" stroke-width="2.5"/></svg>`;
      case "bab6":
        return `<svg viewBox="0 0 64 64" width="52" height="52" fill="none" aria-hidden="true"><path d="M10 52H54" stroke="#7A4420" stroke-width="3" stroke-linecap="round"/><path d="M14 52V28L32 14L50 28V52" fill="#FFFDF7" stroke="#B83B1A" stroke-width="3" stroke-linejoin="round"/><rect x="26" y="36" width="12" height="16" fill="#FFA800" stroke="#7A4420" stroke-width="2.5"/><path d="M8 28L32 10L56 28" stroke="#7A4420" stroke-width="3" stroke-linecap="round"/></svg>`;
      case "kuis":
        return `<svg viewBox="0 0 64 64" width="52" height="52" fill="none" aria-hidden="true"><rect x="14" y="12" width="36" height="42" rx="6" fill="#FFFDF7" stroke="#7A4420" stroke-width="3"/><rect x="24" y="8" width="16" height="8" rx="3" fill="#FFA800" stroke="#7A4420" stroke-width="2.5"/><path d="M22 29L28 35L42 22" stroke="#2D6A3E" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><line x1="22" y1="44" x2="42" y2="44" stroke="#B83B1A" stroke-width="3" stroke-linecap="round"/></svg>`;
      case "diskusi":
        return `<svg viewBox="0 0 64 64" width="52" height="52" fill="none" aria-hidden="true"><path d="M10 16C10 12.7 12.7 10 16 10H40C43.3 10 46 12.7 46 16V32C46 35.3 43.3 38 40 38H22L12 45V38" fill="#FFFDF7" stroke="#1E5CA8" stroke-width="3" stroke-linejoin="round"/><path d="M30 28H48C51.3 28 54 30.7 54 34V46L46 42H30C26.7 42 24 39.3 24 36V34C24 30.7 26.7 28 30 28Z" fill="#DCF2FC" stroke="#1E5CA8" stroke-width="2.5"/></svg>`;
      case "games":
        return `<svg viewBox="0 0 64 64" width="52" height="52" fill="none" aria-hidden="true"><rect x="10" y="20" width="44" height="26" rx="13" fill="#1E5CA8" stroke="#154580" stroke-width="3"/><line x1="22" y1="27" x2="22" y2="39" stroke="#FFFDF7" stroke-width="3.2" stroke-linecap="round"/><line x1="16" y1="33" x2="28" y2="33" stroke="#FFFDF7" stroke-width="3.2" stroke-linecap="round"/><circle cx="41" cy="30" r="3" fill="#FFA800"/><circle cx="46" cy="36" r="3" fill="#86CA4B"/></svg>`;
      default:
        return `<svg viewBox="0 0 64 64" width="52" height="52" fill="none" aria-hidden="true"><circle cx="32" cy="23" r="10" fill="#FFA800" stroke="#7A4420" stroke-width="3"/><path d="M14 52C14 42 22 36 32 36C42 36 50 42 50 52" fill="#FFFDF7" stroke="#2D6A3E" stroke-width="3" stroke-linecap="round"/></svg>`;
    }
  }

  function renderMenuView() {
    const summary = getProgressSummary();
    const cards = [
      { id: "cp", label: "CP", sub: "Capaian Pembelajaran IPAS Fase B" },
      { id: "tp", label: "TP Tiap Bab", sub: "Tujuan & Indikator Bab 5 dan 6" },
      { id: "bab5", label: "Materi Bab 5", sub: "Denah, Arah & Kenampakan Alam" },
      { id: "bab6", label: "Materi Bab 6", sub: "Wilayah & Pemimpin Daerah" },
      { id: "kuis", label: "Kuis Digital", sub: "Evaluasi PG & Soal Uraian" },
      { id: "diskusi", label: "Ruang Diskusi", sub: "Papan Pendapat Teman Sekelas" },
      { id: "games", label: "Games Edukasi", sub: "4 Misi Permainan Interaktif" },
      { id: "profil", label: "Profil Kita", sub: "Kelompok 1 Kelas PGMI 7A" }
    ];

    return `
      ${renderBuntingSvg()}
      <header class="hud-bar">
        <div class="hud-group">
          ${renderHomeIconBtnHtml()}
          ${renderSoundButtonHtml()}
          ${renderBgmButtonHtml()}
          ${renderReadButtonHtml()}
        </div>
        <span class="tag tag-leaf" style="font-size:0.86rem; padding: 6px 14px;">Progres: ${summary.done}/${summary.total} misi selesai</span>
      </header>
      ${renderAudioNoticeHtml()}

      <div class="wood-sign-wrap">
        <div class="wood-sign">
          <h1>MENU UTAMA</h1>
          <p class="wood-sign-sub">Pilih salah satu dari 8 pos Petualangan Bolang di bawah ini</p>
        </div>
      </div>

      <section class="menu-glass-panel" aria-label="Menu utama 8 fitur pembelajaran">
        <div class="menu-grid">
          ${cards
            .map(
              (card) => `
                <a href="#${card.id}" class="menu-tile" data-nav="${card.id}">
                  <div class="menu-tile-card">
                    <span class="menu-tile-icon">${getMenuTileSvg(card.id)}</span>
                    <p class="menu-tile-sub">${escapeHtml(card.sub)}</p>
                  </div>
                  <span class="menu-tile-pill">${escapeHtml(card.label)}</span>
                </a>
              `
            )
            .join("")}
        </div>
      </section>
    `;
  }

  function renderCpView() {
    const items = DATA.cp.pemahaman.filter((item) => {
      if (state.cpFilter === "focus") return item.focus !== null;
      return true;
    });
    return `
      ${renderBuntingSvg()}
      ${renderSubpageHud("menu", "KEMBALI")}

      <div class="ribbon-banner-wrap">
        <div class="ribbon-banner">
          <h1>CAPAIAN PEMBELAJARAN (CP)</h1>
          <p>IPAS Fase B (Umumnya Kelas III dan IV SD/MI)</p>
        </div>
      </div>

      <div class="cp-source-note">${escapeHtml(DATA.cp.referensi)}</div>

      <div class="cp-layout">
        <section class="paper-card" aria-labelledby="cp-pemahaman-title">
          <h2 id="cp-pemahaman-title">Elemen 1: Pemahaman IPAS</h2>
          <p>${escapeHtml(DATA.cp.ringkasan)}</p>
          <div class="tab-bar" role="group" aria-label="Filter butir capaian pembelajaran">
            <button type="button" class="tab-btn ${state.cpFilter === "all" ? "is-active" : ""}" data-cp-filter="all">Semua Butir CP (${DATA.cp.pemahaman.length})</button>
            <button type="button" class="tab-btn ${state.cpFilter === "focus" ? "is-active" : ""}" data-cp-filter="focus">Fokus Bab 5 &amp; Bab 6 (4)</button>
          </div>
          <ul class="cp-list">
            ${items
              .map((item) => {
                const cls = item.focus === "bab5" ? "is-focus" : item.focus === "bab6" ? "is-focus-bab6" : "";
                const badge =
                  item.focus === "bab5"
                    ? `<span class="tag tag-leaf">Terkait Bab 5: Lingkungan Sekitarku</span>`
                    : item.focus === "bab6"
                    ? `<span class="tag tag-brick">Terkait Bab 6: Bagian dari Masyarakat</span>`
                    : "";
                return `
                  <li class="cp-item ${cls}">
                    ${badge}
                    <p class="cp-item-text">${escapeHtml(item.text)}</p>
                  </li>
                `;
              })
              .join("")}
          </ul>
        </section>

        <section class="paper-card" aria-labelledby="cp-proses-title">
          <h2 id="cp-proses-title">Elemen 2: Keterampilan Proses</h2>
          <p>Enam langkah inkuiri ilmiah yang dilatih ketika peserta didik mengamati denah, lingkungan, dan masyarakat.</p>
          <ol class="process-steps">
            ${DATA.cp.keterampilan
              .map(
                (step, idx) => `
                  <li class="process-step">
                    <span class="step-badge" aria-hidden="true">${idx + 1}</span>
                    <div>
                      <h4>${escapeHtml(step.title)}</h4>
                      <p>${escapeHtml(step.desc)}</p>
                    </div>
                  </li>
                `
              )
              .join("")}
          </ol>
          <div style="margin-top: 18px;">
            <a href="#tp" class="btn btn-brick" data-nav="tp">Lanjut ke TP Tiap Bab</a>
          </div>
        </section>
      </div>
    `;
  }

  function bindCpEvents() {
    document.querySelectorAll("[data-cp-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.cpFilter = btn.getAttribute("data-cp-filter");
        renderCurrentView();
      });
    });
  }

  function renderTpView() {
    const activeBab = state.tpTab === "bab6" ? DATA.tp.bab6 : DATA.tp.bab5;
    return `
      ${renderBuntingSvg()}
      ${renderSubpageHud("menu", "KEMBALI")}

      <div class="ribbon-banner-wrap">
        <div class="ribbon-banner">
          <h1>TUJUAN PEMBELAJARAN (TP) TIAP BAB</h1>
          <p>Pola ABCD dan Level Kognitif C1 sampai C3 untuk Kelas III SD/MI</p>
        </div>
      </div>

      <div class="folder-grid folder-grid--2" role="tablist" aria-label="Pilih bab tujuan pembelajaran">
        <button type="button" role="tab" aria-selected="${state.tpTab === "bab5"}" class="folder-btn ${state.tpTab === "bab5" ? "is-active" : ""}" data-tab-label="Bab 5" data-tp-tab="bab5">
          Aku dan Lingkungan Sekitarku (Denah &amp; Peta)
        </button>
        <button type="button" role="tab" aria-selected="${state.tpTab === "bab6"}" class="folder-btn ${state.tpTab === "bab6" ? "is-active" : ""}" data-tab-label="Bab 6" data-tp-tab="bab6">
          Aku Bagian dari Masyarakat (Pemerintahan Daerah)
        </button>
      </div>

      <section class="paper-card" aria-label="${escapeHtml(activeBab.judul)}">
        <div class="tp-overview-grid">
          <div class="info-box">
            <h4>Tujuan Pembelajaran Umum</h4>
            <ul class="bullet-clean">
              ${DATA.tp.umum.map((u) => `<li>${escapeHtml(u)}</li>`).join("")}
            </ul>
          </div>
          <div class="info-box info-box--brick">
            <h4>Tujuan Pembelajaran Buku Siswa (${state.tpTab === "bab5" ? "Bab 5" : "Bab 6"})</h4>
            <ol class="bullet-clean">
              ${activeBab.tpBuku.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
            </ol>
          </div>
        </div>

        <h2 style="margin-bottom: 10px;">Tujuan Pembelajaran Khusus (Pola ABCD)</h2>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col" style="width: 74px;">Kode</th>
                <th scope="col">Rumusan Tujuan Pembelajaran</th>
                <th scope="col" style="width: 155px;">Level Kognitif</th>
              </tr>
            </thead>
            <tbody>
              ${activeBab.tpKhusus
                .map(
                  (row) => `
                    <tr>
                      <td><strong>${escapeHtml(row.no)}</strong></td>
                      <td>${escapeHtml(row.rumusan)}</td>
                      <td><span class="tag ${state.tpTab === "bab5" ? "tag-leaf" : "tag-brick"}">${escapeHtml(row.level)}</span></td>
                    </tr>
                  `
                )
                .join("")}
            </tbody>
          </table>
        </div>

        <h2 style="margin-bottom: 10px;">Indikator Ketercapaian Tujuan dan Penilaian</h2>
        <div class="table-scroll" style="margin-bottom: 16px;">
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col" style="width: 110px;">Tujuan</th>
                <th scope="col">Indikator Ketercapaian</th>
                <th scope="col" style="width: 220px;">Bentuk Penilaian</th>
              </tr>
            </thead>
            <tbody>
              ${activeBab.indikator
                .map(
                  (row) => `
                    <tr>
                      <td><strong>${escapeHtml(row.kode)}</strong></td>
                      <td>${escapeHtml(row.indikator)}</td>
                      <td>${escapeHtml(row.penilaian)}</td>
                    </tr>
                  `
                )
                .join("")}
            </tbody>
          </table>
        </div>

        <a href="#${state.tpTab}" class="btn btn-brick" data-nav="${state.tpTab}">Buka Materi ${state.tpTab === "bab5" ? "Bab 5" : "Bab 6"}</a>
      </section>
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
  }

  function renderBab5View() {
    const topics = [
      { id: "a", tab: "Topik A", label: "Denah Rumahku" },
      { id: "b", tab: "Topik B", label: "Denah Lingkungan & Arah" },
      { id: "c", tab: "Topik C", label: "Kenampakan Alam & Buatan" },
      { id: "d", tab: "Topik D", label: "Contoh, Aktivitas & Latihan" }
    ];

    let topicHtml = "";
    if (state.bab5Topic === "a") {
      const selectedRoom = DATA.bab5.rooms.find((r) => r.id === state.bab5Room) || DATA.bab5.rooms[0];
      topicHtml = `
        <article class="paper-card">
          <h2>Topik A: Denah Rumahku</h2>
          <p><span class="hl-brick">Denah adalah gambar yang menunjukkan letak suatu tempat atau susunan suatu bangunan</span> dalam ukuran jauh lebih kecil daripada keadaan sebenarnya agar tempat atau ruangan mudah dilihat dan dipahami.</p>
          <div class="tp-overview-grid" style="margin-top: 14px; margin-bottom: 14px;">
            <div class="info-box">
              <h4>Manfaat Denah</h4>
              <ul class="bullet-clean">
                <li>Menunjukkan letak suatu tempat atau ruangan.</li>
                <li>Membantu menemukan lokasi yang ingin dituju.</li>
                <li>Menunjukkan susunan ruangan dan benda di dalam bangunan.</li>
                <li>Membantu menentukan arah perjalanan.</li>
              </ul>
            </div>
            <div class="info-box info-box--brick">
              <h4>4 Komponen Denah</h4>
              <ul class="bullet-clean">
                <li><strong>Judul denah</strong>: nama denah yang dibuat.</li>
                <li><strong>Nama tempat atau ruangan</strong>: keterangan lokasi.</li>
                <li><strong>Gambaran lokasi</strong>: susunan atau posisi tempat.</li>
                <li><strong>Penunjuk arah mata angin</strong>: arah utara, selatan, barat, timur.</li>
              </ul>
            </div>
          </div>

          <h3>7 Langkah Cara Membuat Denah Rumah</h3>
          <ol class="bullet-clean">
            <li>Siapkan kertas dan alat tulis.</li>
            <li>Bayangkan atau amati susunan ruangan di rumah.</li>
            <li>Gambarkan batas ruangan dengan garis.</li>
            <li>Tambahkan nama setiap ruangan.</li>
            <li>Gambarkan benda penting di dalam ruangan (meja, kursi, lemari, tempat tidur, rak).</li>
            <li>Lengkapi denah dengan judul dan arah mata angin.</li>
            <li>Periksa kembali agar denah mudah dibaca.</li>
          </ol>
        </article>

        <section class="interactive-lab" aria-labelledby="lab-denah-title">
          <span class="tag tag-leaf" style="margin-bottom: 8px;">Simulasi Interaktif Bab 5</span>
          <h3 id="lab-denah-title">Coba Klik Ruangan pada Denah Rumah!</h3>
          <p>Pilih salah satu ruangan pada gambar denah atau tombol di samping untuk melihat posisi, benda di dalamnya, dan fungsinya.</p>
          <div class="lab-grid">
            <svg viewBox="0 0 420 300" class="floorplan-svg" role="img" aria-label="Denah rumah interaktif dengan 8 bagian ruangan dan penunjuk arah utara">
              <text x="16" y="24" font-family="Fredoka, sans-serif" font-size="14" font-weight="700" fill="#1E2421">DENAH RUMAH KELUARGA</text>
              <g transform="translate(382, 26)">
                <circle cx="0" cy="0" r="16" fill="#E6F4E9" stroke="#2D6A3E" stroke-width="1.5"/>
                <polygon points="0,-11 4,2 0,-1 -4,2" fill="#B83B1A"/>
                <text x="0" y="13" text-anchor="middle" font-family="Poppins, sans-serif" font-size="9" font-weight="700" fill="#2D6A3E">U</text>
              </g>
              <rect x="20" y="42" width="120" height="82" rx="6" fill="#E6F4E9" stroke="#2D6A3E" stroke-width="1.5" class="room-shape ${state.bab5Room === "kamar2" ? "is-selected" : ""}" data-room="kamar2"/>
              <text x="80" y="88" text-anchor="middle" font-family="Poppins, sans-serif" font-size="11" font-weight="600" fill="#1E2421" pointer-events="none">Kamar Anak</text>

              <rect x="146" y="42" width="150" height="82" rx="6" fill="#FCECE6" stroke="#B83B1A" stroke-width="1.5" class="room-shape ${state.bab5Room === "dapur" ? "is-selected" : ""}" data-room="dapur"/>
              <text x="221" y="88" text-anchor="middle" font-family="Poppins, sans-serif" font-size="11" font-weight="600" fill="#1E2421" pointer-events="none">Dapur &amp; Makan</text>

              <rect x="302" y="42" width="98" height="82" rx="6" fill="#DCF2FC" stroke="#1E5CA8" stroke-width="1.5" class="room-shape ${state.bab5Room === "mandi" ? "is-selected" : ""}" data-room="mandi"/>
              <text x="351" y="88" text-anchor="middle" font-family="Poppins, sans-serif" font-size="11" font-weight="600" fill="#1E2421" pointer-events="none">K. Mandi</text>

              <rect x="20" y="130" width="120" height="92" rx="6" fill="#E6F4E9" stroke="#2D6A3E" stroke-width="1.5" class="room-shape ${state.bab5Room === "kamar1" ? "is-selected" : ""}" data-room="kamar1"/>
              <text x="80" y="180" text-anchor="middle" font-family="Poppins, sans-serif" font-size="11" font-weight="600" fill="#1E2421" pointer-events="none">Kamar Utama</text>

              <rect x="146" y="130" width="150" height="46" rx="6" fill="#F8F1E1" stroke="#736857" stroke-width="1.5" class="room-shape ${state.bab5Room === "keluarga" ? "is-selected" : ""}" data-room="keluarga"/>
              <text x="221" y="158" text-anchor="middle" font-family="Poppins, sans-serif" font-size="11" font-weight="600" fill="#1E2421" pointer-events="none">Ruang Keluarga</text>

              <rect x="146" y="182" width="150" height="46" rx="6" fill="#FFFFFF" stroke="#736857" stroke-width="1.5" class="room-shape ${state.bab5Room === "tamu" ? "is-selected" : ""}" data-room="tamu"/>
              <text x="221" y="210" text-anchor="middle" font-family="Poppins, sans-serif" font-size="11" font-weight="600" fill="#1E2421" pointer-events="none">Ruang Tamu</text>

              <rect x="302" y="130" width="98" height="148" rx="6" fill="#F8F1E1" stroke="#736857" stroke-width="1.5" class="room-shape ${state.bab5Room === "garasi" ? "is-selected" : ""}" data-room="garasi"/>
              <text x="351" y="208" text-anchor="middle" font-family="Poppins, sans-serif" font-size="11" font-weight="600" fill="#1E2421" pointer-events="none">Garasi</text>

              <rect x="20" y="234" width="276" height="44" rx="6" fill="#DCFCE7" stroke="#166534" stroke-width="1.5" class="room-shape ${state.bab5Room === "teras" ? "is-selected" : ""}" data-room="teras"/>
              <text x="158" y="261" text-anchor="middle" font-family="Poppins, sans-serif" font-size="11" font-weight="600" fill="#166534" pointer-events="none">Teras &amp; Halaman Depan</text>
            </svg>

            <div>
              <div class="room-buttons" role="group" aria-label="Pilih ruangan pada denah">
                ${DATA.bab5.rooms
                  .map(
                    (room) => `
                      <button type="button" class="chip-btn ${state.bab5Room === room.id ? "is-active" : ""}" data-room-btn="${room.id}">${escapeHtml(room.nama)}</button>
                    `
                  )
                  .join("")}
              </div>
              <div class="info-box">
                <h4>${escapeHtml(selectedRoom.nama)}</h4>
                <p><strong>Letak pada denah:</strong> ${escapeHtml(selectedRoom.posisi)}.</p>
                <p><strong>Contoh benda di dalam:</strong> ${escapeHtml(selectedRoom.isi)}</p>
                <p style="margin-bottom:0;"><strong>Fungsi:</strong> ${escapeHtml(selectedRoom.fungsi)}</p>
              </div>
            </div>
          </div>
        </section>
      `;
    } else if (state.bab5Topic === "b") {
      const dir = DATA.bab5.compassDirections.find((d) => d.code === state.bab5Compass) || DATA.bab5.compassDirections[0];
      topicHtml = `
        <article class="paper-card">
          <h2>Topik B: Denah Tempat Tinggalku dan Arah Mata Angin</h2>
          <p><span class="hl-brick">Denah lingkungan menggambarkan tempat yang lebih luas</span> seperti lingkungan rumah, sekolah, desa, tempat wisata, atau kebun binatang. Jalur yang dilalui dari lokasi awal ke tempat tujuan disebut <span class="hl-brick">rute</span>.</p>
          <h3>Menentukan Arah dengan Matahari</h3>
          <ul class="bullet-clean">
            <li>Matahari terbit dari arah <strong>Timur (T)</strong> dan terbenam di arah <strong>Barat (B)</strong>.</li>
            <li>Jika berdiri menghadap <strong>Utara (U)</strong>, Timur berada di sebelah kanan, Barat di sebelah kiri, dan <strong>Selatan (S)</strong> di belakang kita.</li>
            <li>Alat yang membantu menentukan arah mata angin adalah <strong>kompas</strong>.</li>
          </ul>
        </article>

        <section class="interactive-lab" aria-labelledby="lab-compass-title">
          <span class="tag tag-leaf" style="margin-bottom: 8px;">Simulasi Kompas Interaktif</span>
          <h3 id="lab-compass-title">Coba Putar Arah Menghadapmu!</h3>
          <p>Pilih arah hadap pada tombol di bawah dan amati posisi kanan, kiri, serta belakangmu.</p>
          <div class="lab-grid">
            <div class="compass-stage">
              <svg viewBox="0 0 200 200" class="compass-dial" role="img" aria-label="Kompas menunjuk arah ${escapeHtml(dir.name)}">
                <circle cx="100" cy="100" r="90" fill="#FFFDF7" stroke="#2D6A3E" stroke-width="4"/>
                <circle cx="100" cy="100" r="76" fill="none" stroke="#DDD2BC" stroke-width="1.5" stroke-dasharray="4 4"/>
                <text x="100" y="34" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="18" font-weight="700" fill="#B83B1A">U</text>
                <text x="172" y="106" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="18" font-weight="700" fill="#2D6A3E">T</text>
                <text x="100" y="180" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="18" font-weight="700" fill="#2D6A3E">S</text>
                <text x="28" y="106" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="18" font-weight="700" fill="#2D6A3E">B</text>
                <g class="compass-needle-group" style="transform: rotate(${dir.angle}deg);">
                  <polygon points="100,44 112,100 100,92 88,100" fill="#B83B1A"/>
                  <polygon points="100,156 112,100 100,108 88,100" fill="#2D6A3E"/>
                  <circle cx="100" cy="100" r="8" fill="#FFA800" stroke="#1E2421" stroke-width="2"/>
                </g>
              </svg>
              <div class="compass-controls" role="group" aria-label="Pilih arah hadap kompas">
                ${DATA.bab5.compassDirections
                  .map(
                    (c) => `
                      <button type="button" class="chip-btn ${state.bab5Compass === c.code ? "is-active" : ""}" data-compass="${c.code}">${escapeHtml(c.name)} (${c.code})</button>
                    `
                  )
                  .join("")}
              </div>
            </div>

            <div class="info-box">
              <h4>Jika Kamu Menghadap ${escapeHtml(dir.name)} (${dir.code})</h4>
              <ul class="bullet-clean">
                <li><strong>Sebelah kanan:</strong> ${escapeHtml(dir.right)}</li>
                <li><strong>Sebelah kiri:</strong> ${escapeHtml(dir.left)}</li>
                <li><strong>Di belakangmu:</strong> ${escapeHtml(dir.back)}</li>
              </ul>
              <p style="margin-top: 10px; margin-bottom: 0;">${escapeHtml(dir.tip)}</p>
            </div>
          </div>
        </section>
      `;
    } else if (state.bab5Topic === "c") {
      const f = state.bab5FeatureFilter;
      topicHtml = `
        <article class="paper-card">
          <h2>Topik C: Kenampakan Alam dan Kenampakan Buatan</h2>
          <p><span class="hl-brick">Kenampakan alam terbentuk melalui proses alami</span> (terbagi menjadi daratan dan perairan), sedangkan <span class="hl-brick">kenampakan buatan dibangun oleh manusia</span> untuk memenuhi kebutuhan hidup.</p>

          <div class="tab-bar" role="group" aria-label="Filter jenis kenampakan">
            <button type="button" class="tab-btn tab-btn--leaf ${f === "all" ? "is-active" : ""}" data-feature-filter="all">Semua</button>
            <button type="button" class="tab-btn tab-btn--leaf ${f === "daratan" ? "is-active" : ""}" data-feature-filter="daratan">Alam: Daratan (6)</button>
            <button type="button" class="tab-btn tab-btn--leaf ${f === "perairan" ? "is-active" : ""}" data-feature-filter="perairan">Alam: Perairan (6)</button>
            <button type="button" class="tab-btn tab-btn--leaf ${f === "buatan" ? "is-active" : ""}" data-feature-filter="buatan">Kenampakan Buatan (8)</button>
          </div>

          ${
            f === "all" || f === "daratan"
              ? `
                <h3>Kenampakan Alam Daratan</h3>
                <div class="feature-ledger" style="margin-bottom: 18px;">
                  ${DATA.bab5.daratan
                    .map((item) => `<div class="ledger-card"><h4>${escapeHtml(item.nama)}</h4><p>${escapeHtml(item.arti)}</p></div>`)
                    .join("")}
                </div>
              `
              : ""
          }

          ${
            f === "all" || f === "perairan"
              ? `
                <h3>Kenampakan Alam Perairan</h3>
                <div class="feature-ledger" style="margin-bottom: 18px;">
                  ${DATA.bab5.perairan
                    .map((item) => `<div class="ledger-card"><h4>${escapeHtml(item.nama)}</h4><p>${escapeHtml(item.arti)}</p></div>`)
                    .join("")}
                </div>
                <div class="info-box" style="margin-bottom: 18px;">
                  <h4>Bagian-Bagian Sungai</h4>
                  <ul class="bullet-clean">
                    ${DATA.bab5.bagianSungai.map((b) => `<li><strong>${escapeHtml(b.nama)}:</strong> ${escapeHtml(b.arti)}</li>`).join("")}
                  </ul>
                </div>
              `
              : ""
          }

          ${
            f === "all" || f === "buatan"
              ? `
                <h3>Kenampakan Buatan Manusia</h3>
                <div class="feature-ledger" style="margin-bottom: 18px;">
                  ${DATA.bab5.buatan
                    .map((item) => `<div class="ledger-card"><h4>${escapeHtml(item.nama)}</h4><p>${escapeHtml(item.arti)}</p></div>`)
                    .join("")}
                </div>
              `
              : ""
          }

          <h3>Simbol pada Denah</h3>
          <p>Simbol mewakili suatu tempat, benda, atau kenampakan agar denah lebih ringkas dan mudah dibaca.</p>
          <div class="symbol-row">
            <div class="symbol-tile">
              <span class="symbol-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg></span>
              <span><strong>Simbol Rumah</strong><br><small>Lokasi rumah</small></span>
            </div>
            <div class="symbol-tile">
              <span class="symbol-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="9" r="5"/><line x1="12" y1="14" x2="12" y2="21"/></svg></span>
              <span><strong>Simbol Pohon</strong><br><small>Area penghijauan</small></span>
            </div>
            <div class="symbol-tile">
              <span class="symbol-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 16c3-4 6 4 9 0s6 4 9 0"/><path d="M3 11c3-4 6 4 9 0s6 4 9 0"/></svg></span>
              <span><strong>Garis Berkelok</strong><br><small>Menggambarkan sungai</small></span>
            </div>
            <div class="symbol-tile">
              <span class="symbol-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 10l10-5 10 5-10 5z"/><path d="M6 12v6h12v-6"/></svg></span>
              <span><strong>Simbol Sekolah</strong><br><small>Bangunan sekolah</small></span>
            </div>
            <div class="symbol-tile">
              <span class="symbol-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 15h18"/><path d="M5 15c1.5-5 12.5-5 14 0"/><line x1="6" y1="15" x2="6" y2="19"/><line x1="18" y1="15" x2="18" y2="19"/></svg></span>
              <span><strong>Simbol Jembatan</strong><br><small>Lokasi jembatan</small></span>
            </div>
          </div>
        </article>
      `;
    } else {
      topicHtml = `
        <article class="paper-card">
          <h2>Topik D: Contoh Penggunaan Denah dan 5 Aktivitas</h2>
          <div class="feature-ledger" style="margin-bottom: 18px;">
            <div class="ledger-card"><h4>Denah Rumah</h4><p>Menunjukkan ruang tamu, kamar tidur, dapur, kamar mandi, teras, halaman, dan garasi.</p></div>
            <div class="ledger-card"><h4>Denah Sekolah</h4><p>Menunjukkan gerbang, ruang kelas, kantor, kantin, lapangan, dan kamar mandi.</p></div>
            <div class="ledger-card"><h4>Denah Lingkungan</h4><p>Menunjukkan rumah warga, jalan, sekolah, toko, taman, dan sungai beserta nama jalan.</p></div>
            <div class="ledger-card"><h4>Denah Tempat Wisata</h4><p>Membantu pengunjung menemukan pintu masuk, kandang hewan, taman, dan tempat istirahat.</p></div>
          </div>
          <h3>5 Aktivitas Belajar Mandiri</h3>
          <ol class="bullet-clean">
            <li><strong>Lengkapi Denah:</strong> Tambahkan judul, nama tempat, simbol, dan arah mata angin pada denah rumpang.</li>
            <li><strong>Arah Mata Angin:</strong> Berdiri menghadap utara lalu sebutkan arah timur, barat, dan selatan.</li>
            <li><strong>Cari Rute:</strong> Tentukan rute perjalanan dari lokasi awal ke tujuan pada denah lingkungan.</li>
            <li><strong>Kelompokkan Kenampakan:</strong> Pisahkan kenampakan alam daratan, perairan, dan kenampakan buatan.</li>
            <li><strong>Buat Denah Lingkungan:</strong> Gambar denah sederhana rumah ke sekolah lalu tukarkan dengan teman.</li>
          </ol>
        </article>

        <section class="paper-card" aria-labelledby="coba-pahami-title">
          <h3 id="coba-pahami-title">Coba Pahami (10 Pertanyaan Refleksi Bab 5)</h3>
          <p>Jawablah setiap pertanyaan lebih dulu, lalu buka pembahasan untuk memeriksa pemahamanmu.</p>
          <div class="accordion-list">
            ${DATA.bab5.cobaPahami
              .map(
                (item, idx) => `
                  <div class="accordion-item">
                    <button type="button" class="accordion-trigger" aria-expanded="false" data-acc-btn="b5-${idx}">
                      <span>${escapeHtml(item.q)}</span>
                      <span class="tag tag-neutral" data-acc-label="b5-${idx}">Lihat Jawaban</span>
                    </button>
                    <div class="accordion-panel" id="acc-b5-${idx}" hidden>
                      <p>${escapeHtml(item.a)}</p>
                    </div>
                  </div>
                `
              )
              .join("")}
          </div>
          <div class="cover-actions" style="margin-top: 20px; margin-bottom: 0;">
            <a href="#games" class="btn btn-leaf" data-nav="games">Mainkan Games Bab 5</a>
            <a href="#bab6" class="btn btn-brick" data-nav="bab6">Lanjut ke Materi Bab 6</a>
          </div>
        </section>
      `;
    }

    return `
      ${renderBuntingSvg()}
      ${renderSubpageHud("menu", "KEMBALI")}

      <div class="ribbon-banner-wrap">
        <div class="ribbon-banner">
          <h1>BAB 5: AKU DAN LINGKUNGAN SEKITARKU</h1>
          <p>Denah, Arah Mata Angin, serta Kenampakan Alam dan Buatan</p>
        </div>
      </div>

      <figure class="chapter-hero-media">
        <img src="assets/bab5-kenampakan.jpg" alt="Panorama kenampakan alam berupa gunung, lembah, sungai, pantai, laut, dan kenampakan buatan berupa jembatan, jalan raya, sekolah, rumah, serta taman">
        <figcaption class="chapter-hero-caption">Amati panorama ini: mana saja kenampakan alam (gunung, lembah, sungai, pantai, teluk, tanjung) dan mana kenampakan buatan manusia (jembatan, jalan raya, sekolah, rumah, taman)?</figcaption>
      </figure>

      <div class="callout-bolang">
        <img src="assets/bolang-guide.jpg" alt="Bolang">
        <p><strong>Pesan Bolang:</strong> Pilih folder Topik A sampai D di bawah untuk mempelajari Bab 5 dan mencoba Denah Rumah serta Kompas Interaktif!</p>
      </div>

      <div class="folder-grid" role="tablist" aria-label="Pilih topik Bab 5">
        ${topics
          .map(
            (t) => `
              <button type="button" role="tab" aria-selected="${state.bab5Topic === t.id}" class="folder-btn ${state.bab5Topic === t.id ? "is-active" : ""}" data-tab-label="${t.tab}" data-bab5-topic="${t.id}">
                ${escapeHtml(t.label)}
              </button>
            `
          )
          .join("")}
      </div>

      ${topicHtml}
    `;
  }

  function bindBab5Events() {
    document.querySelectorAll("[data-bab5-topic]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopNarration(false);
        playTone("nav");
        state.bab5Topic = btn.getAttribute("data-bab5-topic");
        renderCurrentView();
      });
    });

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

    document.querySelectorAll("[data-feature-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.bab5FeatureFilter = btn.getAttribute("data-feature-filter");
        renderCurrentView();
      });
    });

    bindAccordions();
  }

  function bindAccordions() {
    document.querySelectorAll("[data-acc-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-acc-btn");
        const panel = document.getElementById(`acc-${key}`);
        const label = document.querySelector(`[data-acc-label="${key}"]`);
        if (!panel) return;
        const expanded = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!expanded));
        panel.hidden = expanded;
        if (label) label.textContent = expanded ? "Lihat Jawaban" : "Sembunyikan";
      });
    });
  }

  function renderBab6View() {
    const topics = [
      { id: "a", tab: "Topik A", label: "Kota, Kabupaten & Desa" },
      { id: "b", tab: "Topik B", label: "Pemerintahan Daerah" },
      { id: "c", tab: "Topik C", label: "Tugas Pemimpin & Pilkada" },
      { id: "d", tab: "Topik D", label: "Istilah, Proyek & Rangkuman" }
    ];

    let topicHtml = "";
    if (state.bab6Topic === "a") {
      topicHtml = `
        <article class="paper-card">
          <h2>Topik A: Kota atau Kabupaten Tempat Aku Tinggal</h2>
          <p><span class="hl-brick">Setiap wilayah memiliki pemimpin yang membantu mengatur wilayah dan melayani masyarakat.</span> Setiap daerah juga memiliki <span class="hl-brick">lambang atau logo daerah</span> berisi gambar hewan, tumbuhan, gunung, bangunan, atau senjata tradisional yang menunjukkan sejarah dan ciri khas daerah tersebut.</p>

          <h3>Kota, Kabupaten, dan 4 Fungsi Ibu Kota</h3>
          <p>Kota dipimpin oleh <strong>Wali Kota</strong>, sedangkan kabupaten dipimpin oleh <strong>Bupati</strong>. Ibu kota memiliki 4 fungsi penting:</p>
          <div class="feature-ledger" style="margin-bottom: 18px;">
            <div class="ledger-card"><h4>Pusat Pemerintahan</h4><p>Tempat kantor pemerintahan kota atau kabupaten untuk melayani warga.</p></div>
            <div class="ledger-card"><h4>Pusat Pendidikan</h4><p>Berbagai sekolah dan fasilitas pendidikan berkembang di wilayah ibu kota.</p></div>
            <div class="ledger-card"><h4>Pusat Informasi</h4><p>Informasi disebarkan ke daerah sekitar lewat televisi, radio, surat kabar, dan internet.</p></div>
            <div class="ledger-card"><h4>Pusat Kegiatan Ekonomi</h4><p>Terdapat kegiatan ekonomi seperti perdagangan dan perkantoran perusahaan.</p></div>
          </div>

          <h3>Perbedaan Wilayah Desa dan Kelurahan</h3>
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col" style="width: 190px;">Aspek</th>
                  <th scope="col">Desa</th>
                  <th scope="col">Kelurahan</th>
                </tr>
              </thead>
              <tbody>
                ${DATA.bab6.desaKelurahan
                  .map(
                    (row) => `
                      <tr>
                        <td><strong>${escapeHtml(row.aspek)}</strong></td>
                        <td>${escapeHtml(row.desa)}</td>
                        <td>${escapeHtml(row.kelurahan)}</td>
                      </tr>
                    `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>

          <div class="tp-overview-grid" style="margin-bottom: 0;">
            <div class="info-box info-box--brick">
              <h4>Sebutan Desa di Daerah Lain</h4>
              <ul class="bullet-clean">
                <li><strong>Nagari</strong> di Sumatra Barat</li>
                <li><strong>Gampong</strong> di Aceh</li>
                <li><strong>Kampung</strong> di Papua dan Kutai Barat</li>
              </ul>
            </div>
            <div class="info-box info-box--brick">
              <h4>Ketentuan RT dan RW (Menurut Buku)</h4>
              <ul class="bullet-clean">
                <li>Setiap <strong>RT</strong> terdiri atas paling sedikit <strong>30 kepala keluarga (KK)</strong>.</li>
                <li>Setiap <strong>RW</strong> terdiri atas paling sedikit <strong>3 RT</strong> dan paling banyak <strong>10 RT</strong>.</li>
                <li>Pembentukan RT/RW berasal dari usulan masyarakat lewat musyawarah yang diselenggarakan lurah atau kepala desa.</li>
              </ul>
            </div>
          </div>
        </article>
      `;
    } else if (state.bab6Topic === "b") {
      const selected = DATA.bab6.wilayah.find((w) => w.level === state.bab6Level) || DATA.bab6.wilayah[0];
      topicHtml = `
        <article class="paper-card">
          <h2>Topik B: Pemerintahan di Daerahku</h2>
          <p><span class="hl-brick">Agar pelayanan masyarakat lebih mudah, kota atau kabupaten dibagi menjadi beberapa kecamatan</span> yang dipimpin seorang <strong>Camat</strong> (ditunjuk oleh wali kota atau bupati). Contoh susunan wilayah dari besar ke kecil: Provinsi Jawa Barat -&gt; Kabupaten/Kota -&gt; Kecamatan -&gt; Desa/Kelurahan -&gt; RW -&gt; RT.</p>
        </article>

        <section class="interactive-lab interactive-lab--brick" aria-labelledby="lab-hierarchy-title">
          <span class="tag tag-brick" style="margin-bottom: 8px;">Simulasi Interaktif: Di Manakah Aku di Peta?</span>
          <h3 id="lab-hierarchy-title">Klik Tingkatan Wilayah dari Terbesar hingga Terkecil</h3>
          <p>Pilih salah satu lapisan wilayah untuk melihat pemimpin, cara penentuan, dan tugasnya.</p>
          <div class="lab-grid">
            <div class="hierarchy-rings" role="group" aria-label="Pilih tingkatan wilayah pemerintahan">
              ${DATA.bab6.wilayah
                .map(
                  (w) => `
                    <button type="button" class="ring-btn ${state.bab6Level === w.level ? "is-active" : ""}" data-wilayah-level="${w.level}">
                      <span><strong>Tingkat ${w.level}:</strong> ${escapeHtml(w.nama)}</span>
                      <span class="ring-sub">${escapeHtml(w.pemimpin)}</span>
                    </button>
                  `
                )
                .join("")}
            </div>

            <div class="info-box info-box--brick">
              <span class="tag tag-brick" style="margin-bottom: 8px;">Tingkat ${selected.level} dari 6</span>
              <h4>${escapeHtml(selected.nama)}</h4>
              <p><strong>Pemimpin:</strong> ${escapeHtml(selected.pemimpin)}</p>
              <p><strong>Cara penentuan:</strong> ${escapeHtml(selected.cara)}</p>
              <p><strong>Tugas &amp; peran:</strong> ${escapeHtml(selected.peran)}</p>
              <p style="margin-bottom: 0;"><strong>Keterangan:</strong> ${escapeHtml(selected.contoh)}</p>
            </div>
          </div>
        </section>

        <article class="paper-card">
          <h3>Tabel Susunan Wilayah dan Pemimpinnya</h3>
          <div class="table-scroll" style="margin-bottom: 0;">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">Tingkatan Wilayah</th>
                  <th scope="col">Pemimpin</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>Provinsi</td><td>Gubernur</td></tr>
                <tr><td>Kota</td><td>Wali Kota</td></tr>
                <tr><td>Kabupaten</td><td>Bupati</td></tr>
                <tr><td>Kecamatan</td><td>Camat</td></tr>
                <tr><td>Kelurahan</td><td>Lurah</td></tr>
                <tr><td>Desa</td><td>Kepala Desa</td></tr>
                <tr><td>Rukun Warga (RW)</td><td>Ketua RW</td></tr>
                <tr><td>Rukun Tetangga (RT)</td><td>Ketua RT</td></tr>
              </tbody>
            </table>
          </div>
        </article>
      `;
    } else if (state.bab6Topic === "c") {
      topicHtml = `
        <article class="paper-card">
          <h2>Topik C: Mengenal Tugas Pemimpin di Daerahku</h2>
          <p><span class="hl-brick">Para pemimpin bekerja sama agar kehidupan masyarakat berjalan tertib</span> dan pelayanan kepada warga terlaksana dengan baik.</p>

          <h3>Perbedaan Pilkada dan Pilkades</h3>
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">Pilkada (Pemilihan Kepala Daerah)</th>
                  <th scope="col">Pilkades (Pemilihan Kepala Desa)</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>Pemilihan kepala daerah.</td><td>Pemilihan kepala desa.</td></tr>
                <tr><td>Memilih bupati atau wali kota.</td><td>Memilih kepala desa.</td></tr>
                <tr><td>Dilakukan oleh rakyat yang memiliki hak pilih di daerah terkait.</td><td>Dilakukan secara langsung oleh warga desa.</td></tr>
              </tbody>
            </table>
          </div>

          <h3>Tugas Pemimpin di Daerah</h3>
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col" style="width: 220px;">Pemimpin</th>
                  <th scope="col">Tugas Utama</th>
                </tr>
              </thead>
              <tbody>
                <tr><td><strong>Ketua RT dan Ketua RW</strong></td><td>Menjadi sarana komunikasi dua arah antara masyarakat dengan pemerintah kelurahan atau desa.</td></tr>
                <tr><td><strong>Lurah dan Kepala Desa</strong></td><td>Melakukan kegiatan pemberdayaan masyarakat.</td></tr>
                <tr><td><strong>Camat</strong></td><td>Mengoordinasikan kegiatan pemberdayaan masyarakat di wilayah kecamatan.</td></tr>
                <tr><td><strong>Bupati dan Wali Kota</strong></td><td>Melindungi masyarakat, meningkatkan mutu kehidupan masyarakat, serta menyelenggarakan pelayanan pendidikan dan kesehatan.</td></tr>
              </tbody>
            </table>
          </div>

          <div class="tp-overview-grid" style="margin-bottom: 0;">
            <div class="info-box info-box--brick">
              <h4>Mengapa Masyarakat Butuh Pemimpin?</h4>
              <p style="margin-bottom: 0;">Pemimpin membantu mengoordinasikan kegiatan, menyelesaikan persoalan bersama, menghubungkan warga dengan pemerintah, serta memastikan aspirasi dan pelayanan masyarakat mendapat perhatian.</p>
            </div>
            <div class="info-box info-box--brick">
              <h4>Analogi Pemimpin di Sekolah</h4>
              <p style="margin-bottom: 0;">Seperti di sekolah yang memiliki kepala sekolah, guru, wali kelas, dan ketua kelas agar kegiatan belajar tertib, di masyarakat juga ada pemimpin pada setiap tingkatan wilayah.</p>
            </div>
          </div>
        </article>
      `;
    } else {
      const savedProj = safeGetStorage(STORAGE_KEYS.miniProject, {
        provinsi: "",
        kotakab: "",
        kecamatan: "",
        desakel: "",
        rw: "",
        rt: ""
      });
      topicHtml = `
        <section class="paper-card" aria-labelledby="glosarium-title">
          <h2 id="glosarium-title">Kartu Istilah Penting (Ketuk untuk Membuka Arti)</h2>
          <p>Klik atau tekan Enter pada kartu untuk melihat arti istilah penting di Bab 6.</p>
          <div class="glossary-grid">
            ${DATA.bab6.glosarium
              .map((g, i) => {
                const flipped = Boolean(state.bab6Flipped[i]);
                return `
                  <button type="button" class="glossary-card ${flipped ? "is-flipped" : ""}" data-glossary="${i}" aria-pressed="${flipped}">
                    <span class="glossary-term">${escapeHtml(g.istilah)}</span>
                    ${
                      flipped
                        ? `<p class="glossary-def">${escapeHtml(g.arti)}</p>`
                        : `<span class="glossary-hint">Ketuk untuk membuka arti</span>`
                    }
                  </button>
                `;
              })
              .join("")}
          </div>
        </section>

        <section class="paper-card" aria-labelledby="proyek-mini-title">
          <h3 id="proyek-mini-title">Proyek Mini: Wilayah Tempat Aku Tinggal</h3>
          <p>Lengkapi informasi wilayah tempat tinggalmu sendiri. Catatan tersimpan di browser perangkatmu.</p>
          <form id="mini-project-form" novalidate>
            <div class="form-grid-2">
              <label class="field-group">
                <span class="field-label">Provinsi</span>
                <input type="text" class="field-input" name="provinsi" value="${escapeHtml(savedProj.provinsi)}" placeholder="Nama provinsimu">
              </label>
              <label class="field-group">
                <span class="field-label">Kota atau Kabupaten</span>
                <input type="text" class="field-input" name="kotakab" value="${escapeHtml(savedProj.kotakab)}" placeholder="Nama kota atau kabupaten">
              </label>
              <label class="field-group">
                <span class="field-label">Kecamatan</span>
                <input type="text" class="field-input" name="kecamatan" value="${escapeHtml(savedProj.kecamatan)}" placeholder="Nama kecamatan">
              </label>
              <label class="field-group">
                <span class="field-label">Desa atau Kelurahan</span>
                <input type="text" class="field-input" name="desakel" value="${escapeHtml(savedProj.desakel)}" placeholder="Nama desa atau kelurahan">
              </label>
              <label class="field-group">
                <span class="field-label">RW</span>
                <input type="text" class="field-input" name="rw" value="${escapeHtml(savedProj.rw)}" placeholder="Contoh: RW 03">
              </label>
              <label class="field-group">
                <span class="field-label">RT</span>
                <input type="text" class="field-input" name="rt" value="${escapeHtml(savedProj.rt)}" placeholder="Contoh: RT 02">
              </label>
            </div>
            <p class="form-error" id="proj-error" role="alert" hidden></p>
            <p class="form-success" id="proj-success" role="status" hidden></p>
            <button type="submit" class="btn btn-brick">Simpan Catatan Wilayahku</button>
          </form>
        </section>

        <article class="paper-card">
          <h3>Rangkuman Bab 6</h3>
          <ul class="bullet-clean">
            ${DATA.bab6.rangkuman.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}
          </ul>
          <div class="cover-actions" style="margin-top: 18px; margin-bottom: 0;">
            <a href="#games" class="btn btn-leaf" data-nav="games">Mainkan Games Bab 6</a>
            <a href="#kuis" class="btn btn-brick" data-nav="kuis">Kerjakan Kuis Digital</a>
          </div>
        </article>
      `;
    }

    return `
      ${renderBuntingSvg()}
      ${renderSubpageHud("menu", "KEMBALI")}

      <div class="ribbon-banner-wrap">
        <div class="ribbon-banner">
          <h1>BAB 6: AKU BAGIAN DARI MASYARAKAT</h1>
          <p>Lambang Daerah, Pemerintahan Daerah, dan Tugas Pemimpin di Masyarakat</p>
        </div>
      </div>

      <figure class="chapter-hero-media">
        <img src="assets/bab6-masyarakat.jpg" alt="Ilustrasi suasana desa dengan sawah dan balai desa di kiri serta wilayah kelurahan dengan kantor pemerintahan, puskesmas, sekolah, dan musyawarah warga di kanan">
        <figcaption class="chapter-hero-caption">Perbandingan kehidupan masyarakat desa (kiri) dan wilayah perkotaan atau kelurahan (kanan) beserta fasilitas pelayanannya.</figcaption>
      </figure>

      <div class="callout-bolang">
        <img src="assets/bolang-guide.jpg" alt="Bolang">
        <p><strong>Pesan Bolang:</strong> Pilih folder Topik A sampai D di bawah untuk menjelajahi tingkatan wilayah dari Provinsi sampai RT dan mengenal para pemimpinnya!</p>
      </div>

      <div class="folder-grid" role="tablist" aria-label="Pilih topik Bab 6">
        ${topics
          .map(
            (t) => `
              <button type="button" role="tab" aria-selected="${state.bab6Topic === t.id}" class="folder-btn ${state.bab6Topic === t.id ? "is-active" : ""}" data-tab-label="${t.tab}" data-bab6-topic="${t.id}">
                ${escapeHtml(t.label)}
              </button>
            `
          )
          .join("")}
      </div>

      ${topicHtml}
    `;
  }

  function bindBab6Events() {
    document.querySelectorAll("[data-bab6-topic]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopNarration(false);
        playTone("nav");
        state.bab6Topic = btn.getAttribute("data-bab6-topic");
        renderCurrentView();
      });
    });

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
          errEl.textContent = "Isi minimal satu kolom wilayah tempat tinggalmu sebelum menyimpan.";
          errEl.hidden = false;
          okEl.hidden = true;
          return;
        }
        errEl.hidden = true;
        safeSetStorage(STORAGE_KEYS.miniProject, payload);
        okEl.textContent = "Catatan wilayah tempat tinggalmu berhasil disimpan di perangkat ini.";
        okEl.hidden = false;
        playTone("correct");
      });
    }
  }

  function initQuiz(mode) {
    state.quizMode = mode;
    if (mode === "bab5") {
      state.quizQuestions = [...DATA.quiz.bab5];
    } else if (mode === "bab6") {
      state.quizQuestions = [...DATA.quiz.bab6];
    } else {
      state.quizQuestions = [...DATA.quiz.bab5.slice(0, 5), ...DATA.quiz.bab6.slice(0, 5)];
    }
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
      let badge = "Penjelajah Pemula";
      let note = "Baca kembali bagian materi yang masih keliru, lalu coba lagi agar nilaimu makin tinggi!";
      if (pct >= 85) {
        badge = "Ahli Petualangan Nusantara";
        note = "Hebat sekali! Kamu sudah memahami denah, arah mata angin, kenampakan alam, dan pemerintahan daerah dengan sangat baik.";
      } else if (pct >= 60) {
        badge = "Penjelajah Tangguh";
        note = "Bagus! Sebagian besar soal sudah terjawab benar. Tinggal perkuat beberapa konsep lagi.";
      }

      stageHtml = `
        <div class="result-banner">
          <div class="result-score-ring">
            <span class="result-score-num">${pct}</span>
            <small>Nilai</small>
          </div>
          <div>
            <span class="tag tag-amber" style="margin-bottom: 8px;">Lencana: ${escapeHtml(badge)}</span>
            <h2>Misi Kuis Selesai!</h2>
            <p>Kamu menjawab benar <strong>${state.quizScore} dari ${total} soal</strong>.</p>
            <p style="color: var(--ink-secondary);">${escapeHtml(note)}</p>
            <div class="cover-actions" style="margin-bottom: 0;">
              <button type="button" class="btn btn-brick" id="quiz-retry-btn">Ulangi Kuis Ini</button>
              <button type="button" class="btn btn-leaf" id="quiz-switch-final">Coba Final Mission</button>
            </div>
          </div>
        </div>
      `;
    } else if (current) {
      const answered = state.quizSelected !== null;
      const isCorrect = state.quizSelected === current.answer;
      const pctBar = Math.round(((state.quizIndex + (answered ? 1 : 0)) / total) * 100);

      stageHtml = `
        <div>
          <div class="quiz-meta">
            <span>Soal ${state.quizIndex + 1} dari ${total} (${escapeHtml(current.bab)})</span>
            <span>Skor sementara: ${state.quizScore}</span>
          </div>
          <div class="progress-track" aria-hidden="true">
            <div class="progress-fill" style="width: ${pctBar}%"></div>
          </div>
          <h2 class="quiz-question">${escapeHtml(current.q)}</h2>
          <div class="option-list" role="group" aria-label="Pilihan jawaban soal">
            ${current.options
              .map((opt, idx) => {
                let cls = "";
                if (answered) {
                  if (idx === current.answer) cls = "is-correct";
                  else if (idx === state.quizSelected) cls = "is-wrong";
                }
                return `
                  <button type="button" class="option-btn ${cls}" data-quiz-opt="${idx}" ${answered ? "disabled" : ""}>
                    <span class="option-letter">${letters[idx]}</span>
                    <span>${escapeHtml(opt)}</span>
                  </button>
                `;
              })
              .join("")}
          </div>

          ${
            answered
              ? `
                <div class="feedback-box ${isCorrect ? "is-correct" : "is-wrong"}" role="status">
                  <strong>${isCorrect ? "Jawaban Benar!" : "Belum Tepat."}</strong> ${escapeHtml(current.explain)}
                </div>
                <div class="quiz-footer">
                  <span>${state.quizIndex + 1 < total ? "Lanjut ke soal berikutnya." : "Semua soal sudah dijawab."}</span>
                  <button type="button" class="btn btn-brick" id="quiz-next-btn">${state.quizIndex + 1 < total ? "Soal Berikutnya" : "Lihat Skor Akhir"}</button>
                </div>
              `
              : ""
          }
        </div>
      `;
    }

    return `
      ${renderBuntingSvg()}
      ${renderSubpageHud("menu", "KEMBALI")}

      <div class="wood-sign-wrap">
        <div class="wood-sign">
          <h1>KUIS DIGITAL</h1>
          <p class="wood-sign-sub">Evaluasi Pilihan Ganda &amp; Final Mission Bab 5 dan Bab 6</p>
        </div>
      </div>

      <div class="quiz-mode-grid" role="group" aria-label="Pilih paket soal kuis">
        <button type="button" class="mode-card ${state.quizMode === "bab5" ? "is-active" : ""}" data-quiz-mode="bab5">
          <span class="tag tag-amber">7 Soal PG</span>
          <h3>Kuis Bab 5</h3>
          <p>Denah, arah mata angin, kenampakan alam dan buatan.</p>
        </button>
        <button type="button" class="mode-card ${state.quizMode === "bab6" ? "is-active" : ""}" data-quiz-mode="bab6">
          <span class="tag tag-amber">7 Soal PG</span>
          <h3>Kuis Bab 6</h3>
          <p>Urutan wilayah, desa/kelurahan, Pilkada, tugas pemimpin.</p>
        </button>
        <button type="button" class="mode-card ${state.quizMode === "final" ? "is-active" : ""}" data-quiz-mode="final">
          <span class="tag tag-amber">10 Soal PG</span>
          <h3>Final Mission</h3>
          <p>Tantangan evaluasi gabungan Bab 5 dan Bab 6.</p>
        </button>
      </div>

      <section class="cork-stage">
        ${stageHtml}
      </section>

      <section class="essay-list" aria-labelledby="uraian-title">
        <div class="paper-card">
          <h2 id="uraian-title">Latihan Soal Uraian Mandiri</h2>
          <p style="color: var(--ink-secondary); margin-bottom: 0;">Tulis jawaban dengan bahasamu sendiri, lalu buka poin pembahasan untuk memeriksa kelengkapannya.</p>
        </div>
        ${DATA.quiz.uraian
          .map((item, idx) => {
            const open = Boolean(state.essayOpen[idx]);
            return `
              <div class="essay-card">
                <span class="tag ${item.bab === "Bab 5" ? "tag-leaf" : "tag-brick"}" style="margin-bottom: 8px;">${escapeHtml(item.bab)}</span>
                <h3>${idx + 1}. ${escapeHtml(item.q)}</h3>
                <label class="field-group" style="margin-top: 10px;">
                  <span class="sr-only">Jawaban uraian nomor ${idx + 1}</span>
                  <textarea class="field-textarea" style="min-height: 76px;" placeholder="Tulis jawabanmu di sini untuk latihan..."></textarea>
                </label>
                <button type="button" class="btn btn-secondary btn-small" data-essay-toggle="${idx}" aria-expanded="${open}">
                  ${open ? "Sembunyikan Poin Jawaban" : "Lihat Poin Jawaban"}
                </button>
                ${
                  open
                    ? `<div class="info-box" style="margin-top: 10px;"><strong>Poin Pembahasan:</strong> ${escapeHtml(item.poin)}</div>`
                    : ""
                }
              </div>
            `;
          })
          .join("")}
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
        if (picked === current.answer) {
          state.quizScore += 1;
          playTone("correct");
        } else {
          playTone("wrong");
        }
        renderCurrentView();
      });
    });

    const nextBtn = document.getElementById("quiz-next-btn");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (state.quizIndex + 1 < state.quizQuestions.length) {
          state.quizIndex += 1;
          state.quizSelected = null;
        } else {
          state.quizFinished = true;
          markProgress("kuis");
          playTone("win");
        }
        renderCurrentView();
      });
    }

    const retryBtn = document.getElementById("quiz-retry-btn");
    if (retryBtn) {
      retryBtn.addEventListener("click", () => {
        initQuiz(state.quizMode);
        renderCurrentView();
      });
    }

    const switchFinal = document.getElementById("quiz-switch-final");
    if (switchFinal) {
      switchFinal.addEventListener("click", () => {
        initQuiz("final");
        renderCurrentView();
      });
    }

    document.querySelectorAll("[data-essay-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = btn.getAttribute("data-essay-toggle");
        state.essayOpen[idx] = !state.essayOpen[idx];
        renderCurrentView();
      });
    });
  }

  function getDiscussionPosts() {
    return safeGetStorage(STORAGE_KEYS.discussions, []);
  }

  function renderDiscussionView() {
    const allPosts = getDiscussionPosts();
    const activePrompt = DATA.discussionPrompts.find((p) => p.id === state.discussionTopic) || DATA.discussionPrompts[0];

    const filtered = allPosts.filter((post) => {
      const matchTopic = state.discussionFilter === "all" || post.topicId === state.discussionFilter;
      const q = state.discussionSearch.trim().toLowerCase();
      const matchSearch =
        !q ||
        post.author.toLowerCase().includes(q) ||
        post.message.toLowerCase().includes(q) ||
        post.topicTitle.toLowerCase().includes(q);
      return matchTopic && matchSearch;
    });

    let feedHtml = "";
    if (state.discussionError) {
      feedHtml = `
        <div class="state-box" role="alert">
          <h3>Penyimpanan Diskusi Bermasalah</h3>
          <p>${escapeHtml(state.discussionError)}</p>
          <button type="button" class="btn btn-secondary btn-small" id="disc-clear-err">Coba Muat Ulang</button>
        </div>
      `;
    } else if (state.discussionLoading) {
      feedHtml = `
        <div class="state-box" role="status">
          <h3>Menyimpan Tanggapanmu...</h3>
          <p>Sedang menambahkan pendapatmu ke papan diskusi kelas.</p>
        </div>
      `;
    } else if (allPosts.length === 0) {
      feedHtml = `
        <div class="state-box">
          <h3>Belum Ada Tanggapan di Papan Diskusi</h3>
          <p>Papan diskusi kelas masih kosong karena belum ada siswa yang mengirim pendapat. Pilih topik pemantik di sebelah kiri, lalu tulis tanggapan pertamamu!</p>
          <button type="button" class="btn btn-sky btn-small" id="disc-focus-form">Tulis Tanggapan Pertama</button>
        </div>
      `;
    } else if (filtered.length === 0) {
      feedHtml = `
        <div class="state-box">
          <h3>Tidak Ada Tanggapan yang Cocok</h3>
          <p>Belum ada kiriman untuk filter topik atau kata kunci tersebut. Tampilkan semua topik untuk melihat kiriman lain.</p>
          <button type="button" class="btn btn-secondary btn-small" id="disc-reset-filter">Tampilkan Semua Topik</button>
        </div>
      `;
    } else {
      feedHtml = `
        <div class="post-list">
          ${filtered
            .map(
              (post) => `
                <article class="post-card">
                  <div class="post-head">
                    <div>
                      <span class="post-author">${escapeHtml(post.author)}</span>
                      <span class="tag tag-neutral" style="margin-left: 6px;">${escapeHtml(post.kelas)}</span>
                      <div class="post-time">${escapeHtml(post.topicTitle)} | ${escapeHtml(post.time)}</div>
                    </div>
                    <span class="tag ${post.bab === "Bab 5" ? "tag-leaf" : "tag-brick"}">${escapeHtml(post.bab)}</span>
                  </div>
                  <p class="post-body">${escapeHtml(post.message)}</p>
                  <div class="post-actions">
                    <button type="button" class="btn btn-secondary btn-small" data-like-post="${post.id}">Setuju (${post.likes || 0})</button>
                    <button type="button" class="btn btn-secondary btn-small" data-del-post="${post.id}">Hapus</button>
                  </div>
                </article>
              `
            )
            .join("")}
        </div>
      `;
    }

    return `
      ${renderSubpageHud("menu", "KEMBALI")}

      <div style="display:flex; justify-content:space-between; align-items:flex-end; gap:16px; flex-wrap:wrap; margin-bottom: 18px;">
        <div class="diskusi-banner" style="margin-bottom: 0;">
          <h1 class="sr-only">Ruang Diskusi IPAS Kelas III</h1>
          <span class="diskusi-block" aria-hidden="true">RUANG</span>
          <span class="diskusi-block diskusi-block--offset" aria-hidden="true">DISKUSI</span>
        </div>
        <button type="button" class="btn btn-brick" id="copy-disc-btn">Salin Rekap Diskusi</button>
      </div>

      <p class="form-success" id="disc-copy-status" role="status" hidden></p>

      <div class="discussion-layout">
        <section class="paper-card paper-card--blue" aria-labelledby="compose-disc-title">
          <h2 id="compose-disc-title">Pilih Topik &amp; Kirim Tanggapan</h2>
          <div class="prompt-picker" role="group" aria-label="Pilih pertanyaan pemantik diskusi">
            ${DATA.discussionPrompts
              .map(
                (p) => `
                  <button type="button" class="prompt-option ${state.discussionTopic === p.id ? "is-active" : ""}" data-disc-prompt="${p.id}">
                    <span class="tag ${p.bab === "Bab 5" ? "tag-leaf" : "tag-brick"}">${escapeHtml(p.bab)}</span>
                    <strong>${escapeHtml(p.title)}</strong>
                  </button>
                `
              )
              .join("")}
          </div>

          <div class="info-box info-box--sky" style="margin-bottom: 16px;">
            <h4>Pertanyaan Pemantik Terpilih</h4>
            <p style="margin-bottom: 0;">${escapeHtml(activePrompt.prompt)}</p>
          </div>

          <form id="discussion-form" novalidate>
            <div class="form-grid-2">
              <label class="field-group">
                <span class="field-label">Nama Siswa</span>
                <input type="text" id="disc-author" class="field-input" placeholder="Tulis namamu" required>
              </label>
              <label class="field-group">
                <span class="field-label">Kelas</span>
                <input type="text" id="disc-kelas" class="field-input" value="Kelas III" placeholder="Contoh: Kelas III A">
              </label>
            </div>
            <label class="field-group">
              <span class="field-label">Pendapat atau Jawabanmu</span>
              <textarea id="disc-message" class="field-textarea" placeholder="Tulis jawaban atau ceritamu di sini..." required></textarea>
            </label>
            <p class="form-error" id="disc-form-error" role="alert" hidden></p>
            <button type="submit" class="btn btn-sky" ${state.discussionLoading ? "disabled" : ""}>
              ${state.discussionLoading ? "Menyimpan..." : "Kirim ke Papan Diskusi"}
            </button>
          </form>
        </section>

        <section class="paper-card paper-card--blue" aria-labelledby="feed-disc-title">
          <h2 id="feed-disc-title">Papan Tanggapan (${allPosts.length})</h2>
          <div class="form-grid-2" style="margin-bottom: 14px;">
            <label class="field-group" style="margin-bottom: 0;">
              <span class="field-label">Filter Topik</span>
              <select id="disc-filter-select" class="field-select">
                <option value="all" ${state.discussionFilter === "all" ? "selected" : ""}>Semua Topik</option>
                ${DATA.discussionPrompts
                  .map(
                    (p) =>
                      `<option value="${p.id}" ${state.discussionFilter === p.id ? "selected" : ""}>${escapeHtml(p.bab)}: ${escapeHtml(p.title)}</option>`
                  )
                  .join("")}
              </select>
            </label>
            <label class="field-group" style="margin-bottom: 0;">
              <span class="field-label">Cari Kata Kunci</span>
              <input type="search" id="disc-search-input" class="field-input" value="${escapeHtml(state.discussionSearch)}" placeholder="Cari nama atau isi...">
            </label>
          </div>
          ${feedHtml}
        </section>
      </div>
    `;
  }

  function bindDiscussionEvents() {
    document.querySelectorAll("[data-disc-prompt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.discussionTopic = btn.getAttribute("data-disc-prompt");
        renderCurrentView();
      });
    });

    const filterSel = document.getElementById("disc-filter-select");
    if (filterSel) {
      filterSel.addEventListener("change", () => {
        state.discussionFilter = filterSel.value;
        renderCurrentView();
      });
    }

    const searchInput = document.getElementById("disc-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        state.discussionSearch = searchInput.value;
        renderCurrentView();
        const restored = document.getElementById("disc-search-input");
        if (restored) {
          restored.focus();
          restored.setSelectionRange(restored.value.length, restored.value.length);
        }
      });
    }

    const focusBtn = document.getElementById("disc-focus-form");
    if (focusBtn) {
      focusBtn.addEventListener("click", () => {
        const input = document.getElementById("disc-author");
        if (input) input.focus();
      });
    }

    const resetBtn = document.getElementById("disc-reset-filter");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        state.discussionFilter = "all";
        state.discussionSearch = "";
        renderCurrentView();
      });
    }

    const clearErr = document.getElementById("disc-clear-err");
    if (clearErr) {
      clearErr.addEventListener("click", () => {
        state.discussionError = "";
        renderCurrentView();
      });
    }

    const form = document.getElementById("discussion-form");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const author = document.getElementById("disc-author").value.trim();
        const kelas = document.getElementById("disc-kelas").value.trim() || "Kelas III";
        const message = document.getElementById("disc-message").value.trim();
        const errEl = document.getElementById("disc-form-error");

        if (author.length < 2) {
          errEl.textContent = "Tuliskan namamu (minimal 2 huruf) sebelum mengirim tanggapan.";
          errEl.hidden = false;
          return;
        }
        if (message.length < 8) {
          errEl.textContent = "Tuliskan tanggapanmu minimal 8 huruf agar jelas dibaca teman sekelas.";
          errEl.hidden = false;
          return;
        }

        errEl.hidden = true;
        const promptObj = DATA.discussionPrompts.find((p) => p.id === state.discussionTopic) || DATA.discussionPrompts[0];
        state.discussionLoading = true;
        renderCurrentView();

        window.setTimeout(() => {
          const posts = getDiscussionPosts();
          const now = new Date();
          const timeLabel = now.toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
          posts.unshift({
            id: `post-${Date.now()}`,
            topicId: promptObj.id,
            topicTitle: promptObj.title,
            bab: promptObj.bab,
            author,
            kelas,
            message,
            time: timeLabel,
            likes: 0
          });
          const saved = safeSetStorage(STORAGE_KEYS.discussions, posts);
          state.discussionLoading = false;
          if (!saved) {
            state.discussionError = "Browser tidak mengizinkan penyimpanan lokal. Aktifkan penyimpanan browser lalu coba lagi.";
          } else {
            state.discussionError = "";
            playTone("correct");
          }
          renderCurrentView();
        }, 220);
      });
    }

    document.querySelectorAll("[data-like-post]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-like-post");
        const posts = getDiscussionPosts().map((p) => (p.id === id ? { ...p, likes: (p.likes || 0) + 1 } : p));
        safeSetStorage(STORAGE_KEYS.discussions, posts);
        playTone("step");
        renderCurrentView();
      });
    });

    document.querySelectorAll("[data-del-post]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-post");
        const posts = getDiscussionPosts().filter((p) => p.id !== id);
        safeSetStorage(STORAGE_KEYS.discussions, posts);
        renderCurrentView();
      });
    });

    const copyBtn = document.getElementById("copy-disc-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        const posts = getDiscussionPosts();
        const statusEl = document.getElementById("disc-copy-status");
        if (posts.length === 0) {
          statusEl.textContent = "Belum ada tanggapan untuk disalin. Kirim minimal satu tanggapan terlebih dahulu.";
          statusEl.hidden = false;
          return;
        }
        const summary = posts
          .map((p, idx) => `${idx + 1}. [${p.bab} - ${p.topicTitle}] ${p.author} (${p.kelas}): ${p.message}`)
          .join("\n");
        try {
          await navigator.clipboard.writeText(summary);
          statusEl.textContent = `Berhasil menyalin ${posts.length} tanggapan diskusi ke papan klip.`;
        } catch {
          statusEl.textContent = "Gagal menyalin otomatis. Kamu dapat menandai dan menyalin teks langsung dari papan tanggapan.";
        }
        statusEl.hidden = false;
      });
    }
  }

  function initMapMission(idx) {
    const mission = DATA.games.mapMissions[idx] || DATA.games.mapMissions[0];
    state.mapMissionIdx = idx;
    state.mapPos = { r: mission.start.r, c: mission.start.c };
    state.mapSteps = 0;
    state.mapMsg = "Gunakan tombol arah Utara, Selatan, Timur, Barat (atau tombol panah pada keyboard) untuk melangkah.";
    state.mapDone = false;
  }

  function moveMapPlayer(dr, dc, dirName) {
    if (state.mapDone) return;
    const nr = state.mapPos.r + dr;
    const nc = state.mapPos.c + dc;
    if (nr < 0 || nr > 4 || nc < 0 || nc > 4) {
      state.mapMsg = `Sudah di tepi peta sebelah ${dirName}. Pilih arah yang lain.`;
      playTone("wrong");
      renderCurrentView();
      return;
    }
    const cell = DATA.games.mapGrid[nr][nc];
    if (cell.type === "water") {
      state.mapMsg = `Arah ${dirName} ada Sungai! Cari petak Jembatan untuk menyeberang dengan aman.`;
      playTone("wrong");
      renderCurrentView();
      return;
    }
    state.mapPos = { r: nr, c: nc };
    state.mapSteps += 1;
    const mission = DATA.games.mapMissions[state.mapMissionIdx];
    if (nr === mission.goal.r && nc === mission.goal.c) {
      state.mapDone = true;
      state.mapMsg = `Berhasil! Kamu sampai di ${cell.label} dalam ${state.mapSteps} langkah!`;
      markProgress("gameMap");
      playTone("win");
    } else {
      state.mapMsg = `Bergerak ke ${dirName} menuju ${cell.label}.`;
      playTone("step");
    }
    renderCurrentView();
  }

  function resetLadderGame() {
    const base = [...DATA.games.wilayahOrder];
    // Susunan awal diacak agar berbeda dari kunci jawaban.
    state.ladderItems = [base[2], base[5], base[0], base[4], base[1], base[3]];
    state.ladderChecked = false;
    state.ladderScore = 0;
  }

  function renderGamesView() {
    let boardHtml = "";

    if (state.gameTab === "map") {
      const mission = DATA.games.mapMissions[state.mapMissionIdx];
      boardHtml = `
        <div class="map-game-layout">
          <div>
            <div class="map-compass-legend">
              <span>Utara = Atas | Selatan = Bawah</span>
              <span>Barat = Kiri | Timur = Kanan</span>
            </div>
            <div class="map-grid" role="grid" aria-label="Peta denah lingkungan 5 kali 5">
              ${DATA.games.mapGrid
                .map((row, r) =>
                  row
                    .map((cell, c) => {
                      const isPlayer = state.mapPos.r === r && state.mapPos.c === c;
                      const isGoal = mission.goal.r === r && mission.goal.c === c;
                      const classes = [
                        "map-cell",
                        cell.type === "water" ? "is-water" : "",
                        cell.type === "bridge" ? "is-bridge" : "",
                        isGoal ? "is-goal" : "",
                        isPlayer ? "is-player" : ""
                      ].join(" ");
                      return `
                        <div class="${classes}" role="gridcell">
                          <span>${escapeHtml(cell.label)}</span>
                          ${isPlayer ? `<span class="player-token">Bolang</span>` : ""}
                          ${isGoal && !isPlayer ? `<span class="tag tag-leaf" style="font-size:0.62rem;padding:1px 5px;margin-top:2px;">Tujuan</span>` : ""}
                        </div>
                      `;
                    })
                    .join("")
                )
                .join("")}
            </div>
          </div>

          <div>
            <span class="tag tag-leaf" style="margin-bottom: 8px;">Game Bab 5 | Misi ${state.mapMissionIdx + 1} dari ${DATA.games.mapMissions.length}</span>
            <h2>${escapeHtml(mission.title)}</h2>
            <p>${escapeHtml(mission.brief)}</p>
            <div class="info-box" style="margin-bottom: 12px;" role="status">
              <strong>Status Langkah (${state.mapSteps}):</strong> ${escapeHtml(state.mapMsg)}
            </div>

            <div class="dpad" aria-label="Kontrol arah mata angin">
              <button type="button" class="dpad-btn dpad-u" data-move="U" aria-label="Gerak ke Utara">Utara</button>
              <button type="button" class="dpad-btn dpad-b" data-move="B" aria-label="Gerak ke Barat">Barat</button>
              <div class="dpad-c" aria-hidden="true">Arah</div>
              <button type="button" class="dpad-btn dpad-t" data-move="T" aria-label="Gerak ke Timur">Timur</button>
              <button type="button" class="dpad-btn dpad-s" data-move="S" aria-label="Gerak ke Selatan">Selatan</button>
            </div>

            <div class="cover-actions" style="margin-bottom: 0;">
              <button type="button" class="btn btn-secondary btn-small" id="map-reset-btn">Ulangi Misi</button>
              <button type="button" class="btn btn-brick btn-small" id="map-next-btn">Ganti Misi (${((state.mapMissionIdx + 1) % DATA.games.mapMissions.length) + 1}/${DATA.games.mapMissions.length})</button>
            </div>
          </div>
        </div>
      `;
    } else if (state.gameTab === "sort") {
      const total = DATA.games.kenampakanCards.length;
      const card = DATA.games.kenampakanCards[state.sortIndex];
      boardHtml = state.sortDone
        ? `
          <div class="result-banner">
            <div class="result-score-ring">
              <span class="result-score-num">${state.sortScore}/${total}</span>
              <small>Benar</small>
            </div>
            <div>
              <span class="tag tag-leaf" style="margin-bottom: 8px;">Game Bab 5 Selesai</span>
              <h2>Pilah Kenampakan Alam &amp; Buatan Selesai!</h2>
              <p>Kamu berhasil memilah <strong>${state.sortScore} dari ${total}</strong> kenampakan dengan tepat.</p>
              <button type="button" class="btn btn-brick" id="sort-replay-btn">Mainkan Lagi</button>
            </div>
          </div>
        `
        : `
          <div>
            <div class="quiz-meta">
              <span>Kartu ${state.sortIndex + 1} dari ${total}</span>
              <span>Skor: ${state.sortScore}</span>
            </div>
            <div class="sort-card-box">
              <span class="tag tag-leaf" style="margin-bottom: 6px;">Termasuk kategori manakah ini?</span>
              <div class="sort-card-title">${escapeHtml(card.nama)}</div>
              <p style="margin: 0; color: var(--ink-secondary); font-size: 0.9rem;">Pilih kategori di bawah (atau tekan tombol angka 1, 2, 3 pada keyboard).</p>
            </div>

            <div class="sort-bins">
              <button type="button" class="sort-bin-btn" data-sort-pick="daratan" ${state.sortFeedback ? "disabled" : ""}>
                <span>1. Alam: Daratan</span>
                <span class="sort-bin-sub">Gunung, bukit, pantai...</span>
              </button>
              <button type="button" class="sort-bin-btn" data-sort-pick="perairan" ${state.sortFeedback ? "disabled" : ""}>
                <span>2. Alam: Perairan</span>
                <span class="sort-bin-sub">Sungai, danau, laut...</span>
              </button>
              <button type="button" class="sort-bin-btn" data-sort-pick="buatan" ${state.sortFeedback ? "disabled" : ""}>
                <span>3. Kenampakan Buatan</span>
                <span class="sort-bin-sub">Dibuat oleh manusia</span>
              </button>
            </div>

            ${
              state.sortFeedback
                ? `
                  <div class="feedback-box ${state.sortFeedback.ok ? "is-correct" : "is-wrong"}" role="status">
                    <strong>${state.sortFeedback.ok ? "Tepat sekali!" : "Belum tepat."}</strong> ${escapeHtml(state.sortFeedback.text)}
                  </div>
                  <div class="quiz-footer">
                    <span></span>
                    <button type="button" class="btn btn-brick" id="sort-next-btn">${state.sortIndex + 1 < total ? "Kartu Berikutnya" : "Lihat Skor"}</button>
                  </div>
                `
                : ""
            }
          </div>
        `;
    } else if (state.gameTab === "ladder") {
      boardHtml = `
        <div>
          <span class="tag tag-brick" style="margin-bottom: 8px;">Game Bab 6 | Susun Wilayah</span>
          <h2>Susun Urutan Wilayah dari Terbesar ke Terkecil!</h2>
          <p>Gunakan tombol <strong>Naik</strong> dan <strong>Turun</strong> untuk menyusun urutan wilayah pemerintahan dari nomor 1 (terbesar) hingga nomor 6 (terkecil).</p>

          <div class="ladder-list">
            ${state.ladderItems
              .map((item, idx) => {
                const expectedIdx = DATA.games.wilayahOrder.findIndex((w) => w.id === item.id);
                const isRight = expectedIdx === idx;
                const rowCls = state.ladderChecked ? (isRight ? "is-correct" : "is-wrong") : "";
                return `
                  <div class="ladder-row ${rowCls}">
                    <div class="ladder-left">
                      <span class="ladder-rank">${idx + 1}</span>
                      <div>
                        <strong>${escapeHtml(item.nama)}</strong>
                        <div style="font-size: 0.84rem; color: var(--ink-secondary);">${escapeHtml(item.pemimpin)} ${
                          state.ladderChecked ? (isRight ? "| Urutan Tepat" : `| Seharusnya nomor ${expectedIdx + 1}`) : ""
                        }</div>
                      </div>
                    </div>
                    <div class="ladder-controls">
                      <button type="button" class="ladder-move" data-ladder-up="${idx}" ${idx === 0 ? "disabled" : ""} aria-label="Pindahkan ${escapeHtml(item.nama)} ke atas">Naik</button>
                      <button type="button" class="ladder-move" data-ladder-down="${idx}" ${idx === state.ladderItems.length - 1 ? "disabled" : ""} aria-label="Pindahkan ${escapeHtml(item.nama)} ke bawah">Turun</button>
                    </div>
                  </div>
                `;
              })
              .join("")}
          </div>

          ${
            state.ladderChecked
              ? `
                <div class="feedback-box ${state.ladderScore === 6 ? "is-correct" : "is-wrong"}" role="status">
                  ${
                    state.ladderScore === 6
                      ? "<strong>Sempurna (6/6)!</strong> Urutan wilayahmu dari Provinsi sampai RT sudah tepat semua."
                      : `<strong>Skor sementara: ${state.ladderScore} dari 6 tepat.</strong> Perbaiki baris yang ditandai lalu periksa lagi!`
                  }
                </div>
              `
              : ""
          }

          <div class="cover-actions" style="margin-top: 16px; margin-bottom: 0;">
            <button type="button" class="btn btn-brick" id="ladder-check-btn">Periksa Urutan</button>
            <button type="button" class="btn btn-secondary" id="ladder-reset-btn">Acak Ulang</button>
          </div>
        </div>
      `;
    } else {
      const total = DATA.games.roleCases.length;
      const item = DATA.games.roleCases[state.roleIndex];
      const answered = state.roleSelected !== null;
      boardHtml = state.roleDone
        ? `
          <div class="result-banner">
            <div class="result-score-ring">
              <span class="result-score-num">${state.roleScore}/${total}</span>
              <small>Tepat</small>
            </div>
            <div>
              <span class="tag tag-brick" style="margin-bottom: 8px;">Game Bab 6 Selesai</span>
              <h2>Misi Siapa yang Bertugas Selesai!</h2>
              <p>Kamu mencocokkan <strong>${state.roleScore} dari ${total}</strong> situasi masyarakat dengan pemimpin yang tepat.</p>
              <button type="button" class="btn btn-brick" id="role-replay-btn">Mainkan Lagi</button>
            </div>
          </div>
        `
        : `
          <div>
            <div class="quiz-meta">
              <span>Situasi ${state.roleIndex + 1} dari ${total}</span>
              <span>Skor: ${state.roleScore}</span>
            </div>
            <div class="info-box info-box--brick" style="margin-bottom: 16px;">
              <h4>Situasi di Masyarakat</h4>
              <p style="font-size: 1.03rem; margin-bottom: 0;">${escapeHtml(item.kasus)}</p>
            </div>
            <p style="font-weight: 600;">Siapakah pemimpin yang paling tepat bertugas menangani situasi tersebut?</p>
            <div class="option-list">
              ${item.pilihan
                .map((opt, idx) => {
                  let cls = "";
                  if (answered) {
                    if (idx === item.answer) cls = "is-correct";
                    else if (idx === state.roleSelected) cls = "is-wrong";
                  }
                  return `
                    <button type="button" class="option-btn ${cls}" data-role-opt="${idx}" ${answered ? "disabled" : ""}>
                      <span class="option-letter">${idx + 1}</span>
                      <span>${escapeHtml(opt)}</span>
                    </button>
                  `;
                })
                .join("")}
            </div>
            ${
              answered
                ? `
                  <div class="feedback-box ${state.roleSelected === item.answer ? "is-correct" : "is-wrong"}" role="status">
                    <strong>${state.roleSelected === item.answer ? "Tepat!" : "Belum Tepat."}</strong> ${escapeHtml(item.explain)}
                  </div>
                  <div class="quiz-footer">
                    <span></span>
                    <button type="button" class="btn btn-brick" id="role-next-btn">${state.roleIndex + 1 < total ? "Situasi Berikutnya" : "Lihat Skor Akhir"}</button>
                  </div>
                `
                : ""
            }
          </div>
        `;
    }

    return `
      ${renderBuntingSvg()}
      ${renderSubpageHud("menu", "KEMBALI")}

      <div class="wood-sign-wrap">
        <div class="wood-sign">
          <h1>GAMES EDUKASI</h1>
          <p class="wood-sign-sub">4 Misi Permainan Petualangan Bolang (Bab 5 &amp; Bab 6)</p>
        </div>
      </div>

      <div class="tab-bar" role="tablist" aria-label="Pilih jenis permainan">
        <button type="button" role="tab" aria-selected="${state.gameTab === "map"}" class="tab-btn tab-btn--leaf ${state.gameTab === "map" ? "is-active" : ""}" data-game-tab="map">1. Misi Cari Jalan (Bab 5)</button>
        <button type="button" role="tab" aria-selected="${state.gameTab === "sort"}" class="tab-btn tab-btn--leaf ${state.gameTab === "sort" ? "is-active" : ""}" data-game-tab="sort">2. Pilah Kenampakan (Bab 5)</button>
        <button type="button" role="tab" aria-selected="${state.gameTab === "ladder"}" class="tab-btn ${state.gameTab === "ladder" ? "is-active" : ""}" data-game-tab="ladder">3. Susun Wilayah (Bab 6)</button>
        <button type="button" role="tab" aria-selected="${state.gameTab === "role"}" class="tab-btn ${state.gameTab === "role" ? "is-active" : ""}" data-game-tab="role">4. Siapa yang Bertugas? (Bab 6)</button>
      </div>

      <section class="cork-stage">
        ${boardHtml}
      </section>
    `;
  }

  function bindGamesEvents() {
    document.querySelectorAll("[data-game-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopNarration(false);
        playTone("nav");
        state.gameTab = btn.getAttribute("data-game-tab");
        renderCurrentView();
      });
    });

    document.querySelectorAll("[data-move]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dir = btn.getAttribute("data-move");
        if (dir === "U") moveMapPlayer(-1, 0, "Utara");
        if (dir === "S") moveMapPlayer(1, 0, "Selatan");
        if (dir === "B") moveMapPlayer(0, -1, "Barat");
        if (dir === "T") moveMapPlayer(0, 1, "Timur");
      });
    });

    const mapReset = document.getElementById("map-reset-btn");
    if (mapReset) {
      mapReset.addEventListener("click", () => {
        initMapMission(state.mapMissionIdx);
        renderCurrentView();
      });
    }

    const mapNext = document.getElementById("map-next-btn");
    if (mapNext) {
      mapNext.addEventListener("click", () => {
        const nextIdx = (state.mapMissionIdx + 1) % DATA.games.mapMissions.length;
        initMapMission(nextIdx);
        renderCurrentView();
      });
    }

    document.querySelectorAll("[data-sort-pick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        handleSortPick(btn.getAttribute("data-sort-pick"));
      });
    });

    const sortNext = document.getElementById("sort-next-btn");
    if (sortNext) {
      sortNext.addEventListener("click", () => {
        if (state.sortIndex + 1 < DATA.games.kenampakanCards.length) {
          state.sortIndex += 1;
          state.sortFeedback = null;
        } else {
          state.sortDone = true;
          markProgress("gameSort");
          playTone("win");
        }
        renderCurrentView();
      });
    }

    const sortReplay = document.getElementById("sort-replay-btn");
    if (sortReplay) {
      sortReplay.addEventListener("click", () => {
        state.sortIndex = 0;
        state.sortScore = 0;
        state.sortFeedback = null;
        state.sortDone = false;
        renderCurrentView();
      });
    }

    document.querySelectorAll("[data-ladder-up]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-ladder-up"));
        if (idx <= 0) return;
        const arr = [...state.ladderItems];
        [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
        state.ladderItems = arr;
        state.ladderChecked = false;
        playTone("step");
        renderCurrentView();
      });
    });

    document.querySelectorAll("[data-ladder-down]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-ladder-down"));
        if (idx >= state.ladderItems.length - 1) return;
        const arr = [...state.ladderItems];
        [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
        state.ladderItems = arr;
        state.ladderChecked = false;
        playTone("step");
        renderCurrentView();
      });
    });

    const ladderCheck = document.getElementById("ladder-check-btn");
    if (ladderCheck) {
      ladderCheck.addEventListener("click", () => {
        let correct = 0;
        state.ladderItems.forEach((item, idx) => {
          if (DATA.games.wilayahOrder[idx].id === item.id) correct += 1;
        });
        state.ladderChecked = true;
        state.ladderScore = correct;
        if (correct === 6) {
          markProgress("gameLadder");
          playTone("win");
        } else {
          playTone("wrong");
        }
        renderCurrentView();
      });
    }

    const ladderReset = document.getElementById("ladder-reset-btn");
    if (ladderReset) {
      ladderReset.addEventListener("click", () => {
        resetLadderGame();
        renderCurrentView();
      });
    }

    document.querySelectorAll("[data-role-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.roleSelected !== null) return;
        const idx = Number(btn.getAttribute("data-role-opt"));
        const item = DATA.games.roleCases[state.roleIndex];
        state.roleSelected = idx;
        if (idx === item.answer) {
          state.roleScore += 1;
          playTone("correct");
        } else {
          playTone("wrong");
        }
        renderCurrentView();
      });
    });

    const roleNext = document.getElementById("role-next-btn");
    if (roleNext) {
      roleNext.addEventListener("click", () => {
        if (state.roleIndex + 1 < DATA.games.roleCases.length) {
          state.roleIndex += 1;
          state.roleSelected = null;
        } else {
          state.roleDone = true;
          markProgress("gameRole");
          playTone("win");
        }
        renderCurrentView();
      });
    }

    const roleReplay = document.getElementById("role-replay-btn");
    if (roleReplay) {
      roleReplay.addEventListener("click", () => {
        state.roleIndex = 0;
        state.roleScore = 0;
        state.roleSelected = null;
        state.roleDone = false;
        renderCurrentView();
      });
    }
  }

  function handleSortPick(pick) {
    if (state.sortFeedback || state.sortDone) return;
    const card = DATA.games.kenampakanCards[state.sortIndex];
    const ok = card.kategori === pick;
    if (ok) {
      state.sortScore += 1;
      playTone("correct");
    } else {
      playTone("wrong");
    }
    state.sortFeedback = { ok, text: card.info };
    renderCurrentView();
  }

  function getActiveProfile() {
    const saved = safeGetStorage(STORAGE_KEYS.profile, null);
    if (saved && Array.isArray(saved.members)) {
      return { ...DATA.defaultProfile, ...saved };
    }
    return DATA.defaultProfile;
  }

  function getInitials(name, fallbackIdx) {
    if (!name || name.startsWith("[")) return `A${fallbackIdx}`;
    const parts = name.trim().split(/\s+/).slice(0, 2);
    return parts.map((p) => p[0].toUpperCase()).join("") || `A${fallbackIdx}`;
  }

  function renderProfileView() {
    const profile = getActiveProfile();
    return `
      ${renderSubpageHud("menu", "MENU UTAMA")}

      <section class="profil-top-grid" aria-label="Identitas Kelompok 1 PGMI 7A">
        <div class="profil-outer-card">
          <div class="profil-dashed-inner">
            <h1>Identitas Penyusun</h1>
            <ul class="profil-bullet-list">
              <li><span class="profil-dot" aria-hidden="true"></span><span><strong>Kelompok:</strong> ${escapeHtml(profile.kelompok)} (${escapeHtml(profile.kelas)})</span></li>
              <li><span class="profil-dot" aria-hidden="true"></span><span><strong>Tema Media:</strong> ${escapeHtml(profile.tema)}</span></li>
              <li><span class="profil-dot" aria-hidden="true"></span><span><strong>Mata Pelajaran:</strong> ${escapeHtml(profile.mapel)}</span></li>
              <li><span class="profil-dot" aria-hidden="true"></span><span><strong>Instansi / Kampus:</strong> ${escapeHtml(profile.kampus)}</span></li>
              <li><span class="profil-dot" aria-hidden="true"></span><span><strong>Mata Kuliah:</strong> ${escapeHtml(profile.matkul)}</span></li>
              <li><span class="profil-dot" aria-hidden="true"></span><span><strong>Dosen Pengampu:</strong> ${escapeHtml(profile.dosen)}</span></li>
            </ul>
            <button type="button" class="btn btn-brick" id="open-profile-modal-btn">Isi Nama Anggota Sementara</button>
          </div>
        </div>

        <figure class="profil-portrait-card">
          <img src="assets/bolang-guide.jpg" alt="Maskot Bolang mewakili slot foto kelompok penyusun PGMI 7A">
          <figcaption class="profil-portrait-caption">Slot foto kelompok dapat diganti dengan foto asli Kelompok 1 PGMI 7A saat data disusulkan.</figcaption>
        </figure>
      </section>

      <div class="member-grid" aria-label="Daftar anggota kelompok">
        ${profile.members
          .map((m, idx) => {
            const isPlaceholder = !m.nama || m.nama.startsWith("[");
            return `
              <article class="member-card ${isPlaceholder ? "is-placeholder" : ""}">
                <div class="member-avatar" aria-hidden="true">${escapeHtml(getInitials(m.nama, idx + 1))}</div>
                <div>
                  <h2 class="member-name">${escapeHtml(m.nama)}</h2>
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
    if (openBtn) {
      openBtn.addEventListener("click", openProfileModal);
    }
  }

  function openProfileModal() {
    const backdrop = document.getElementById("profile-modal-backdrop");
    const container = document.getElementById("edit-members-container");
    const errEl = document.getElementById("profile-form-error");
    if (!backdrop || !container) return;

    lastFocusedBeforeModal = document.activeElement;
    const profile = getActiveProfile();
    document.getElementById("edit-kampus").value = profile.kampus.startsWith("[") ? "" : profile.kampus;
    document.getElementById("edit-dosen").value = profile.dosen.startsWith("[") ? "" : profile.dosen;
    document.getElementById("edit-matkul").value = profile.matkul.startsWith("[") ? "" : profile.matkul;
    if (errEl) errEl.hidden = true;

    container.innerHTML = profile.members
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
    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === "function") {
      lastFocusedBeforeModal.focus();
    }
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
      if (document.hidden) {
        stopBgm();
        stopNarration(false);
      } else if (state.bgmEnabled) {
        startBgm();
      }
    });

    window.addEventListener("hashchange", () => {
      const next = getRouteFromHash();
      if (next !== state.route) {
        navigateTo(next, false);
      }
    });

    const drawerClose = document.getElementById("drawer-close");
    const drawerBackdrop = document.getElementById("drawer-backdrop");
    if (drawerClose) drawerClose.addEventListener("click", () => closeDrawer(true));
    if (drawerBackdrop) drawerBackdrop.addEventListener("click", () => closeDrawer(true));

    const modalClose = document.getElementById("profile-modal-close");
    const modalBackdrop = document.getElementById("profile-modal-backdrop");
    if (modalClose) modalClose.addEventListener("click", closeProfileModal);
    if (modalBackdrop) {
      modalBackdrop.addEventListener("click", (e) => {
        if (e.target === modalBackdrop) closeProfileModal();
      });
    }

    const profileReset = document.getElementById("profile-reset-btn");
    if (profileReset) {
      profileReset.addEventListener("click", () => {
        try {
          localStorage.removeItem(STORAGE_KEYS.profile);
        } catch {
          // Abaikan jika penyimpanan lokal dibatasi.
        }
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
        const members = DATA.defaultProfile.members.map((def, i) => {
          const nama = String(fd.get(`nama_${i}`) || "").trim();
          const nim = String(fd.get(`nim_${i}`) || "").trim();
          const peran = String(fd.get(`peran_${i}`) || "").trim();
          return {
            id: def.id,
            nama: nama || def.nama,
            nim: nim || def.nim,
            peran: peran || def.peran
          };
        });
        safeSetStorage(STORAGE_KEYS.profile, { kampus, dosen, matkul, members });
        playTone("correct");
        closeProfileModal();
        renderCurrentView();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeDrawer(true);
        closeProfileModal();
        return;
      }

      if (state.route !== "games") return;
      const tag = document.activeElement ? document.activeElement.tagName : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (state.gameTab === "map" && !state.mapDone) {
        if (e.key === "ArrowUp") {
          e.preventDefault();
          moveMapPlayer(-1, 0, "Utara");
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          moveMapPlayer(1, 0, "Selatan");
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          moveMapPlayer(0, -1, "Barat");
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          moveMapPlayer(0, 1, "Timur");
        }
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
