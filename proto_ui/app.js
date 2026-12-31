(() => {
  const MAX_LIVES = 3;
  const DIRS = {
    N: { dr: -1, dc: 0, opp: "S" },
    S: { dr: 1, dc: 0, opp: "N" },
    W: { dr: 0, dc: -1, opp: "E" },
    E: { dr: 0, dc: 1, opp: "W" },
  };
  const ARROW_TO_DIR = {
    ArrowUp: "N",
    ArrowDown: "S",
    ArrowLeft: "W",
    ArrowRight: "E",
  };

  const LEVEL_LABELS = {
    1: "Starter",
    2: "Very Easy",
    3: "Easy",
    4: "Gentle",
    5: "Moderate",
    6: "Medium",
    7: "Tricky",
    8: "Hard",
    9: "Very Hard",
    10: "Fiendish",
  };

  const boardEl = document.getElementById("board");
  const livesEl = document.getElementById("lives");
  const scenicBtnEl = document.getElementById("btn-scenic");
  const mapNavBtnEl = document.getElementById("btn-map");
  const mapViewEl = document.getElementById("map-view");
  const puzzleWorkspaceEl = document.getElementById("puzzle-workspace");
  const mapArchiveBarEl = document.getElementById("map-archive-bar");
  const backCurrentMapBtnEl = document.getElementById("btn-back-current-map");
  const mapCountryTitleEl = document.getElementById("map-country-title");
  const mapGuessBarEl = document.getElementById("map-guess-bar");
  const mapGuessFormEl = document.getElementById("map-guess-form");
  const mapGuessInputEl = document.getElementById("map-guess-input");
  const countrySuggestionsEl = document.getElementById("country-suggestions");
  const mapGuessFeedbackEl = document.getElementById("map-guess-feedback");
  const mapRevealedStampEl = document.getElementById("map-revealed-stamp");
  const mapSetupBarEl = document.getElementById("map-setup-bar");
  const completedMapsBtnEl = document.getElementById("btn-completed-maps");
  const completedMapsPanelEl = document.getElementById("completed-maps-panel");
  const completedMapsSummaryEl = document.getElementById("completed-maps-summary");
  const completedMapsGridEl = document.getElementById("completed-maps-grid");
  const closeCompletedBtnEl = document.getElementById("btn-close-completed");
  const mapFrameEl = document.getElementById("map-frame");
  const railwayMapGridEl = document.getElementById("railway-map-grid");
  const mapStatusLineEl = document.getElementById("map-status-line");
  const mapProgressPillEl = document.getElementById("map-progress-pill");
  const mapLevelPillEl = document.getElementById("map-level-pill");
  const mapSizeButtons = Array.from(document.querySelectorAll(".map-size-btn"));
  const mapMaxLevelEl = document.getElementById("map-max-level");
  const newMapBtnEl = document.getElementById("btn-new-map");
  const mapCloseBtnEl = document.getElementById("btn-map-close");
  const mapFinaleBannerEl = document.getElementById("map-finale-banner");
  const mapFinaleTextEl = document.getElementById("map-finale-text");
  const mapNextCountryBtnEl = document.getElementById("btn-map-next-country");
  const mapReplayBtnEl = document.getElementById("btn-map-replay");
  const mapPlayBarEl = document.getElementById("map-play-bar");
  const backToMapBtnEl = document.getElementById("btn-back-to-map");
  const mapTileInfoEl = document.getElementById("map-tile-info");
  const mapHintBtnEl = document.getElementById("btn-map-hint");
  const mapNextBtnEl = document.getElementById("btn-map-next");
  const levelSelectEl = document.getElementById("level-select");
  const seedDisplayEl = document.getElementById("seed-display");
  const bookmarkBtnEl = document.getElementById("btn-bookmark");
  const installBtnEl = document.getElementById("btn-install");
  const updateBannerEl = document.getElementById("update-banner");
  const updateNowBtnEl = document.getElementById("btn-update-now");
  const updateLaterBtnEl = document.getElementById("btn-update-later");
  const timerBtnEl = document.getElementById("btn-timer");
  const rulesBtnEl = document.getElementById("btn-rules");
  const rulesModalEl = document.getElementById("rules-modal");
  const rulesCloseBtnEl = document.getElementById("btn-rules-close");
  const rulesOkBtnEl = document.getElementById("btn-rules-ok");
  const soundBtnEl = document.getElementById("btn-sound");
  const prevBtnEl = document.getElementById("btn-prev");
  const historyListEl = document.getElementById("history-list");
  const historyTabs = Array.from(document.querySelectorAll(".history-tab"));
  const feedbackEl = document.getElementById("feedback");
  const bannerEl = document.getElementById("banner");
  const seedFormEl = document.getElementById("seed-form");
  const seedInputEl = document.getElementById("seed-input");
  const sizeButtons = Array.from(document.querySelectorAll(".size-btn"));
  const playModeButtons = Array.from(document.querySelectorAll(".play-mode-btn"));
  const modeButtons = Array.from(document.querySelectorAll(".mode-btn"));

  const PLAY_MODE_KEY = "bellasLoco.playMode.v1";
  const SCENIC_MODE_KEY = "bellasLoco.scenic.v1";
  const VALID_SIZES = [6, 8, 10];
  let state = null;
  let currentLevel = 5;
  let currentSize = 6;
  let scenicMode = false;
  try {
    scenicMode = localStorage.getItem(SCENIC_MODE_KEY) === "1";
  } catch (_) {}
  let playMode = "lives"; // "lives" | "free"
  try {
    const savedMode = localStorage.getItem(PLAY_MODE_KEY);
    if (savedMode === "free" || savedMode === "lives") playMode = savedMode;
  } catch (_) {}
  let tapMode = "select"; // "select" | "y" | "x"

  // Detect touch/mobile vs. laptop/desktop so tips and button tooltips match the user's device
  let isTouchUI =
    typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;

  function applyDeviceLabels() {
    const modeYBtn = document.querySelector('.mode-btn[data-mode="y"]');
    const modeXBtn = document.querySelector('.mode-btn[data-mode="x"]');
    const freeBtn = document.querySelector('.play-mode-btn[data-play-mode="free"]');

    if (scenicBtnEl) {
      const verb = isTouchUI ? "Tap" : "Click";
      scenicBtnEl.title = scenicMode
        ? `Scenic mode ON (ponds, cottages, mountains & trees) — ${verb.toLowerCase()} for Classic`
        : `Scenic mode OFF — ${verb.toLowerCase()} for countryside puzzles with cottages, mountains & trees`;
    }

    if (isTouchUI) {
      if (modeYBtn) {
        modeYBtn.textContent = "Tap: Track";
        modeYBtn.title = "Tap grass to mark Track — tap existing pieces to remove in Free Play";
      }
      if (modeXBtn) {
        modeXBtn.textContent = "Tap: Empty (×)";
        modeXBtn.title = "Tap grass to mark Empty — tap existing pieces to remove in Free Play";
      }
      if (freeBtn) {
        freeBtn.title = "No lives lost — use Tap: Track or Tap: Empty to remove pieces";
      }
      if (seedDisplayEl) seedDisplayEl.title = "Tap to copy puzzle code";
    } else {
      if (modeYBtn) {
        modeYBtn.textContent = "Tap: Track (Y)";
        modeYBtn.title = "Click grass to mark Track (or press Y) — removes pieces in Free Play";
      }
      if (modeXBtn) {
        modeXBtn.textContent = "Tap: Empty (X)";
        modeXBtn.title = "Click grass to mark Empty (or press X / Right-Click) — removes pieces in Free Play";
      }
      if (freeBtn) {
        freeBtn.title = "No lives lost — remove track or × using Tap modes or Backspace";
      }
      if (seedDisplayEl) seedDisplayEl.title = "Click to copy puzzle code";
    }
  }

  // ---- Optional Egg-Timer (OFF / dimmed by default) ----
  const timerState = {
    enabled: false,
    running: false,
    elapsedMs: 0,
    startedAt: 0,
    intervalId: null,
  };

  function formatDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad2 = (v) => String(v).padStart(2, "0");
    return hrs > 0 ? `${hrs}:${pad2(mins)}:${pad2(secs)}` : `${mins}:${pad2(secs)}`;
  }

  function getTimerElapsedMs() {
    if (!timerState.enabled) return 0;
    return timerState.running
      ? timerState.elapsedMs + (performance.now() - timerState.startedAt)
      : timerState.elapsedMs;
  }

  function eggTimerSvg() {
    return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <line x1="6" y1="2.5" x2="18" y2="2.5"/>
      <line x1="6" y1="21.5" x2="18" y2="21.5"/>
      <path d="M7.5 2.5v3.2c0 2.3 2 4.3 4.5 6.3 2.5-2 4.5-4 4.5-6.3V2.5"/>
      <path d="M7.5 21.5v-3.2c0-2.3 2-4.3 4.5-6.3 2.5 2 4.5 4 4.5 6.3v3.2"/>
      <path d="M9.8 18.8h4.4L12 15.8z" fill="currentColor" stroke="none"/>
    </svg>`;
  }

  function renderTimerButton() {
    if (!timerBtnEl) return;
    const actionWord = isTouchUI ? "Tap" : "Click";
    if (!timerState.enabled) {
      timerBtnEl.innerHTML = eggTimerSvg();
      timerBtnEl.className = "timer-btn";
      timerBtnEl.setAttribute("aria-pressed", "false");
      timerBtnEl.title = `${actionWord} to start timer`;
      return;
    }
    const text = formatDuration(getTimerElapsedMs());
    const finished = Boolean(state && state.status === "won");
    timerBtnEl.innerHTML = `${eggTimerSvg()}<span>${text}</span>`;
    timerBtnEl.className = "timer-btn active" + (finished ? " finished" : "");
    timerBtnEl.setAttribute("aria-pressed", "true");
    timerBtnEl.title = finished
      ? `Solved in ${text} (${actionWord.toLowerCase()} to hide timer)`
      : `${actionWord} to stop and hide timer`;
  }

  function pauseTimer() {
    if (timerState.running) {
      timerState.elapsedMs += performance.now() - timerState.startedAt;
      timerState.running = false;
    }
    if (timerState.intervalId !== null) {
      clearInterval(timerState.intervalId);
      timerState.intervalId = null;
    }
    renderTimerButton();
  }

  function resumeTimer() {
    if (!timerState.enabled || timerState.running) return;
    if (state && state.status !== "playing") return;
    timerState.running = true;
    timerState.startedAt = performance.now();
    if (timerState.intervalId === null) {
      timerState.intervalId = setInterval(renderTimerButton, 250);
    }
    renderTimerButton();
  }

  function resetTimerForPuzzle() {
    pauseTimer();
    timerState.elapsedMs = 0;
    if (timerState.enabled) {
      resumeTimer();
    } else {
      renderTimerButton();
    }
  }

  function toggleTimer() {
    if (timerState.enabled) {
      pauseTimer();
      timerState.enabled = false;
      timerState.elapsedMs = 0;
      renderTimerButton();
    } else {
      timerState.enabled = true;
      timerState.elapsedMs = 0;
      if (state && state.status === "playing" && !isRulesOpen()) {
        resumeTimer();
      } else {
        renderTimerButton();
      }
    }
  }

  const dragState = {
    active: false,
    pointerId: null,
    lastR: -1,
    lastC: -1,
    didDragExtend: false,
  };
  const activePointers = new Set();

  // ---- Synthesized Web Audio Sound Effects (zero external files) ----
  const SOUND_KEY = "bellasLoco.soundMuted.v1";
  let soundMuted = false;
  try {
    soundMuted = localStorage.getItem(SOUND_KEY) === "1";
  } catch (_) {}

  let audioCtx = null;
  let noiseBuffer = null;

  function ensureAudio() {
    if (soundMuted) return null;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!audioCtx) {
        audioCtx = new Ctx();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      if (!noiseBuffer) {
        const len = Math.floor(audioCtx.sampleRate * 0.6);
        noiseBuffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      }
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function updateSoundButton() {
    if (!soundBtnEl) return;
    const svgOn = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none"/>
      <path d="M15.5 8.5a5 5 0 0 1 0 7"/>
      <path d="M19 5.5a9.5 9.5 0 0 1 0 13"/>
    </svg>`;
    const svgOff = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none"/>
      <line x1="22" y1="9" x2="16" y2="15"/>
      <line x1="16" y1="9" x2="22" y2="15"/>
    </svg>`;
    soundBtnEl.innerHTML = `${soundMuted ? svgOff : svgOn}<span>${soundMuted ? "Muted" : "Sound"}</span>`;
    soundBtnEl.classList.toggle("muted", soundMuted);
    soundBtnEl.setAttribute("aria-pressed", String(!soundMuted));
    soundBtnEl.title = soundMuted ? "Turn sound effects on" : "Mute sound effects";
  }

  const SFX = {
    trackLay() {
      const ctx = ensureAudio();
      if (!ctx) return;
      const t = ctx.currentTime;
      // Warm double wooden-rail click ("clack-clack")
      [0, 0.048].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const baseFreq = idx === 0 ? 270 : 350;
        osc.frequency.setValueAtTime(baseFreq, t + offset);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, t + offset + 0.055);
        gain.gain.setValueAtTime(0.001, t + offset);
        gain.gain.linearRampToValueAtTime(idx === 0 ? 0.16 : 0.12, t + offset + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.06);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t + offset);
        osc.stop(t + offset + 0.065);
      });
    },

    chuff(soft = false) {
      const ctx = ensureAudio();
      if (!ctx || !noiseBuffer) return;
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(soft ? 850 : 1050, t);
      filter.Q.setValueAtTime(1.4, t);
      const gain = ctx.createGain();
      const peak = soft ? 0.065 : 0.095;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start(t);
      src.stop(t + 0.12);
    },

    markY() {
      const ctx = ensureAudio();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, t); // C5 warm plink
      osc.frequency.exponentialRampToValueAtTime(659.25, t + 0.08);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    },

    markX() {
      const ctx = ensureAudio();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.exponentialRampToValueAtTime(190, t + 0.045);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.055);
    },

    remove() {
      const ctx = ensureAudio();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(280, t);
      osc.frequency.exponentialRampToValueAtTime(195, t + 0.065);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.085, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.075);
    },

    wrong() {
      const ctx = ensureAudio();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(142, t + 0.22);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    },

    splash() {
      const ctx = ensureAudio();
      if (!ctx) return;
      const t = ctx.currentTime;
      // Cute bubbly water plop + soft splash shimmer
      const osc = ctx.createOscillator();
      const g1 = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.exponentialRampToValueAtTime(760, t + 0.09);
      g1.gain.setValueAtTime(0.001, t);
      g1.gain.linearRampToValueAtTime(0.13, t + 0.012);
      g1.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(g1).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);

      if (noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const filt = ctx.createBiquadFilter();
        filt.type = "bandpass";
        filt.frequency.setValueAtTime(1900, t);
        filt.Q.setValueAtTime(1.1, t);
        const g2 = ctx.createGain();
        g2.gain.setValueAtTime(0.001, t + 0.015);
        g2.gain.linearRampToValueAtTime(0.08, t + 0.035);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        src.connect(filt).connect(g2).connect(ctx.destination);
        src.start(t + 0.015);
        src.stop(t + 0.19);
      }
    },

    whistle() {
      const ctx = ensureAudio();
      if (!ctx) return;
      const t = ctx.currentTime;
      // Cozy vintage multi-chime steam whistle: "TOOT — TOOOOT!" (D5 + F#5 + A5)
      const freqs = [587.33, 739.99, 880.0];
      const blasts = [
        { start: 0.0, dur: 0.18 },
        { start: 0.27, dur: 0.42 },
      ];
      for (const blast of blasts) {
        const t0 = t + blast.start;
        const t1 = t0 + blast.dur;
        for (let i = 0; i < freqs.length; i++) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = i === 0 ? "triangle" : "sine";
          osc.frequency.setValueAtTime(freqs[i] * 0.992, t0);
          osc.frequency.linearRampToValueAtTime(freqs[i], t0 + 0.035);
          const peak = i === 0 ? 0.08 : 0.055;
          gain.gain.setValueAtTime(0.001, t0);
          gain.gain.linearRampToValueAtTime(peak, t0 + 0.03);
          gain.gain.setValueAtTime(peak * 0.92, t1 - 0.06);
          gain.gain.exponentialRampToValueAtTime(0.001, t1);
          osc.connect(gain).connect(ctx.destination);
          osc.start(t0);
          osc.stop(t1 + 0.02);
        }
        // Soft breathy steam hiss underneath the whistle
        if (noiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = noiseBuffer;
          const filt = ctx.createBiquadFilter();
          filt.type = "bandpass";
          filt.frequency.setValueAtTime(1600, t0);
          filt.Q.setValueAtTime(2.0, t0);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, t0);
          g.gain.linearRampToValueAtTime(0.03, t0 + 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, t1);
          src.connect(filt).connect(g).connect(ctx.destination);
          src.start(t0);
          src.stop(t1 + 0.02);
        }
      }
    },

    outOfSteam() {
      const ctx = ensureAudio();
      if (!ctx) return;
      const t = ctx.currentTime;
      if (noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const filt = ctx.createBiquadFilter();
        filt.type = "bandpass";
        filt.frequency.setValueAtTime(1300, t);
        filt.frequency.exponentialRampToValueAtTime(340, t + 0.45);
        filt.Q.setValueAtTime(1.2, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.11, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
        src.connect(filt).connect(g).connect(ctx.destination);
        src.start(t);
        src.stop(t + 0.5);
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(392, t);
      osc.frequency.exponentialRampToValueAtTime(261.6, t + 0.36);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    },
  };

  // ---- Puzzle Code, History & Favorites ----
  const STORAGE_KEY = "bellasLoco.puzzleLog.v1";
  const MAX_RECENT = 14;
  let historyTab = "recent"; // "recent" | "saved"
  const navBackStack = []; // codes visited before the current puzzle in this session

  function sanitizeLogEntry(raw) {
    if (!raw || typeof raw !== "object") return null;
    const size = Number(raw.size);
    const level = Number(raw.level);
    const seed = Number(raw.seed);
    const scenic = Boolean(raw.scenic);
    if (!VALID_SIZES.includes(size) || !Number.isInteger(level) || level < 1 || level > 10) {
      return null;
    }
    if (!Number.isInteger(seed) || seed < 0) return null;
    const water = raw.water === "pond" || raw.water === "river" ? raw.water : null;
    const bestTime =
      typeof raw.bestTime === "string" && /^\d{1,2}:\d{2}(:\d{2})?$/.test(raw.bestTime)
        ? raw.bestTime
        : null;
    return {
      code: formatPuzzleCode(size, level, seed, scenic),
      size,
      level,
      scenic,
      label: LEVEL_LABELS[level] || "",
      seed,
      water,
      solved: Boolean(raw.solved),
      bestTime,
    };
  }

  function loadLogStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.recent) && Array.isArray(parsed.saved)) {
          return {
            recent: parsed.recent.map(sanitizeLogEntry).filter(Boolean).slice(0, MAX_RECENT),
            saved: parsed.saved.map(sanitizeLogEntry).filter(Boolean),
          };
        }
      }
    } catch (_) {
      // Ignore storage errors (e.g. private browsing)
    }
    return { recent: [], saved: [] };
  }

  let logStore = loadLogStore();

  function saveLogStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(logStore));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function formatPuzzleCode(size, level, seed, scenic = false) {
    return `${size}${scenic ? "S" : ""}-L${level}-${seed}`;
  }

  function parsePuzzleCode(raw) {
    const cleaned = String(raw || "").trim().replace(/^#/, "");
    if (!cleaned) return null;

    // Matches: "8-L5-42", "10S-L7-999", "6S-l3-12", "10-5-42", "8x8S L5 42"
    const full = cleaned.match(/^(6|8|10)(?:x(?:6|8|10))?(S)?[\s\-_:]+L?(\d{1,2})[\s\-_:#]+(\d+)$/i);
    if (full) {
      const size = Number(full[1]);
      const scenic = Boolean(full[2]);
      const level = Number(full[3]);
      const seed = Number(full[4]);
      if (VALID_SIZES.includes(size) && level >= 1 && level <= 10 && Number.isFinite(seed)) {
        return { size, level, seed, scenic };
      }
      return null;
    }

    // Plain integer seed -> uses currently selected size, level, and Scenic mode
    if (/^\d+$/.test(cleaned)) {
      return { size: currentSize, level: currentLevel, seed: Number(cleaned), scenic: scenicMode };
    }
    return null;
  }

  function currentPuzzleCode() {
    if (!state || !state.puzzle) return null;
    return formatPuzzleCode(state.puzzle.size, state.puzzle.level, state.puzzle.seed, Boolean(state.puzzle.scenic));
  }

  function isCodeSaved(code) {
    return logStore.saved.some((item) => item.code === code);
  }

  function recordPuzzleInHistory(puzzle, { pushPrevFrom = null } = {}) {
    const isScenic = Boolean(puzzle.scenic);
    const code = formatPuzzleCode(puzzle.size, puzzle.level, puzzle.seed, isScenic);
    if (pushPrevFrom && pushPrevFrom !== code) {
      navBackStack.push(pushPrevFrom);
      if (navBackStack.length > 30) navBackStack.shift();
    }

    const existingRecent = logStore.recent.find((x) => x.code === code);
    const existingSaved = logStore.saved.find((x) => x.code === code);
    const entry = {
      code,
      size: puzzle.size,
      level: puzzle.level,
      scenic: isScenic,
      label: puzzle.difficulty_label || LEVEL_LABELS[puzzle.level] || "",
      seed: puzzle.seed,
      water: puzzle.water_kind || null,
      solved: Boolean(existingRecent?.solved || existingSaved?.solved),
      bestTime: existingRecent?.bestTime || existingSaved?.bestTime || null,
    };

    logStore.recent = [entry, ...logStore.recent.filter((x) => x.code !== code)].slice(0, MAX_RECENT);
    if (existingSaved) {
      logStore.saved = logStore.saved.map((x) => (x.code === code ? { ...x, ...entry } : x));
    }
    saveLogStore();

    try {
      window.history.replaceState(null, "", `#${code}`);
    } catch (_) {
      // Ignore history API restrictions
    }
    renderHistory();
    updateNavButtons();
  }

  function markCurrentPuzzleSolved(timeStr = null) {
    const code = currentPuzzleCode();
    if (!code) return;
    const apply = (x) =>
      x.code === code ? { ...x, solved: true, bestTime: timeStr || x.bestTime || null } : x;
    logStore.recent = logStore.recent.map(apply);
    logStore.saved = logStore.saved.map(apply);
    saveLogStore();
    renderHistory();
  }

  function toggleBookmarkCode(code) {
    if (!code) return;
    if (isCodeSaved(code)) {
      logStore.saved = logStore.saved.filter((x) => x.code !== code);
    } else {
      const source =
        logStore.recent.find((x) => x.code === code) ||
        (state && currentPuzzleCode() === code
          ? {
              code,
              size: state.puzzle.size,
              level: state.puzzle.level,
              scenic: Boolean(state.puzzle.scenic),
              label: state.puzzle.difficulty_label || LEVEL_LABELS[state.puzzle.level] || "",
              seed: state.puzzle.seed,
              water: state.puzzle.water_kind || null,
              solved: state.status === "won",
            }
          : null);
      if (source) {
        logStore.saved = [source, ...logStore.saved.filter((x) => x.code !== code)];
      }
    }
    saveLogStore();
    renderHud();
    renderHistory();
  }

  function updateNavButtons() {
    if (prevBtnEl) {
      prevBtnEl.disabled = navBackStack.length === 0;
    }
  }

  function renderHistory() {
    if (!historyListEl) return;
    const items = historyTab === "saved" ? logStore.saved : logStore.recent;
    const activeCode = currentPuzzleCode();

    historyListEl.textContent = "";
    if (items.length === 0) {
      const emptyEl = document.createElement("div");
      emptyEl.className = "history-empty";
      emptyEl.textContent =
        historyTab === "saved"
          ? "Click ☆ next to a puzzle code to save favorites here."
          : "Your played puzzles will appear here.";
      historyListEl.appendChild(emptyEl);
      return;
    }

    for (const item of items) {
      const row = document.createElement("div");
      row.className = "history-item" + (item.code === activeCode ? " current" : "");
      const saved = isCodeSaved(item.code);
      const extraTag = item.scenic ? " · Scenic" : item.water ? ` · ${item.water}` : "";

      const goBtn = document.createElement("button");
      goBtn.type = "button";
      goBtn.className = "history-go";
      goBtn.title = `Open puzzle ${item.code}`;

      const codeSpan = document.createElement("span");
      codeSpan.className = "history-code";
      codeSpan.textContent = item.code;
      if (item.solved) {
        const solvedSpan = document.createElement("span");
        solvedSpan.className = "history-solved";
        solvedSpan.title = item.bestTime ? `Solved in ${item.bestTime}` : "Solved";
        solvedSpan.textContent = item.bestTime ? `✓ ${item.bestTime}` : "✓";
        codeSpan.appendChild(solvedSpan);
      }

      const metaSpan = document.createElement("span");
      metaSpan.className = "history-meta";
      metaSpan.textContent = `${item.size}×${item.size} · ${item.level}/10 ${item.label}${extraTag}`;

      goBtn.appendChild(codeSpan);
      goBtn.appendChild(metaSpan);
      goBtn.addEventListener("click", () => {
        jumpToCode(item.code);
      });

      const starBtn = document.createElement("button");
      starBtn.type = "button";
      starBtn.className = "history-star" + (saved ? " saved" : "");
      starBtn.title = saved ? "Remove from Saved" : "Save puzzle";
      starBtn.textContent = saved ? "★" : "☆";
      starBtn.addEventListener("click", () => {
        toggleBookmarkCode(item.code);
      });

      row.appendChild(goBtn);
      row.appendChild(starBtn);
      historyListEl.appendChild(row);
    }
  }

  function jumpToCode(codeStr, { isBackNav = false } = {}) {
    const parsed = parsePuzzleCode(codeStr);
    if (!parsed) {
      setFeedback("Enter a seed (e.g. 42) or puzzle code (e.g. 8-L5-42 or 10S-L5-42).", "error");
      return;
    }
    setActiveSizeButton(parsed.size);
    setActiveLevelControl(parsed.level);
    setScenicMode(parsed.scenic, { reload: false });
    loadPuzzle(parsed.seed, parsed.level, parsed.size, { isBackNav, scenic: parsed.scenic });
  }

  // ---- Steam Locomotive Overlay & Animation Engine ----
  const SVG_NS = "http://www.w3.org/2000/svg";
  const locoOverlayEl = document.createElementNS(SVG_NS, "svg");
  locoOverlayEl.setAttribute("class", "loco-overlay");
  locoOverlayEl.setAttribute("aria-hidden", "true");

  const locoTrackPathEl = document.createElementNS(SVG_NS, "path");
  locoTrackPathEl.setAttribute("fill", "none");
  locoTrackPathEl.setAttribute("stroke", "none");

  const steamLayerEl = document.createElementNS(SVG_NS, "g");
  const coachGroupEl = document.createElementNS(SVG_NS, "g");
  coachGroupEl.style.display = "none";
  coachGroupEl.innerHTML = `
    <ellipse cx="0" cy="3" rx="23" ry="13.5" fill="rgba(26, 38, 16, 0.25)"/>
    <rect x="-22" y="-12.5" width="44" height="25" rx="5" fill="#9c5a2d" stroke="#5b3114" stroke-width="1.8"/>
    <rect x="-18" y="-9.5" width="36" height="19" rx="3.5" fill="#f7ead0" stroke="#c8923e" stroke-width="1.4"/>
    <rect x="-13" y="-6.5" width="26" height="13" rx="2.5" fill="#c0392b" stroke="#8e281d" stroke-width="1.1"/>
    <line x1="-13" y1="0" x2="13" y2="0" stroke="#f5d896" stroke-width="1.4" stroke-dasharray="4 3"/>
    <circle cx="22" cy="0" r="2.2" fill="#d49b3d"/>
    <circle cx="-22" cy="0" r="2.2" fill="#d49b3d"/>
  `;

  const locoGroupEl = document.createElementNS(SVG_NS, "g");
  locoGroupEl.innerHTML = `
    <!-- Soft shadow -->
    <ellipse cx="1" cy="3.5" rx="29" ry="15.5" fill="rgba(24, 36, 14, 0.28)"/>
    <!-- Coupler & rear buffer -->
    <rect x="-30" y="-4" width="5" height="8" rx="1.5" fill="#475569"/>
    <!-- Crimson cab -->
    <rect x="-26" y="-14" width="19" height="28" rx="4" fill="#c0392b" stroke="#7f1d1d" stroke-width="1.8"/>
    <rect x="-23" y="-10.5" width="13" height="21" rx="2.5" fill="#a93226" stroke="#f3c669" stroke-width="1.1"/>
    <rect x="-19" y="-5.5" width="6.5" height="11" rx="2" fill="#fef3c7" stroke="#b9833a" stroke-width="1"/>
    <!-- Emerald boiler -->
    <rect x="-8" y="-11.5" width="29" height="23" rx="7" fill="#1e6f54" stroke="#114635" stroke-width="1.8"/>
    <!-- Boiler glossy highlight -->
    <rect x="-4" y="-8" width="21" height="4.2" rx="2.1" fill="rgba(255, 255, 255, 0.28)"/>
    <!-- Brass boiler bands -->
    <rect x="-1" y="-11.5" width="2.8" height="23" fill="#e0a943"/>
    <rect x="8" y="-11.5" width="2.8" height="23" fill="#e0a943"/>
    <!-- Brass steam dome -->
    <circle cx="3.5" cy="0" r="4.6" fill="#e6b24c" stroke="#8a5a14" stroke-width="1.3"/>
    <circle cx="2.5" cy="-1.2" r="1.6" fill="#fef3c7"/>
    <!-- Front smokebox & chimney -->
    <rect x="15" y="-10" width="9" height="20" rx="4" fill="#2c3540" stroke="#181f26" stroke-width="1.5"/>
    <circle cx="19" cy="0" r="5.6" fill="#1f2937" stroke="#e0a943" stroke-width="1.7"/>
    <circle cx="19" cy="0" r="2.7" fill="#0f172a"/>
    <!-- Golden cowcatcher / front nose -->
    <path d="M23 -10 L30 -4 L30 4 L23 10 Z" fill="#d99b38" stroke="#8a5a14" stroke-width="1.4" stroke-linejoin="round"/>
    <!-- Warm brass headlamps -->
    <circle cx="25.5" cy="-7" r="2.4" fill="#fef08a" stroke="#b45309" stroke-width="1"/>
    <circle cx="25.5" cy="7" r="2.4" fill="#fef08a" stroke="#b45309" stroke-width="1"/>
  `;

  locoOverlayEl.appendChild(locoTrackPathEl);
  locoOverlayEl.appendChild(coachGroupEl);
  locoOverlayEl.appendChild(locoGroupEl);
  locoOverlayEl.appendChild(steamLayerEl);

  const locoAnim = {
    rafId: null,
    lastDist: 0,
    lastChainKey: "",
    lastPuffAt: 0,
    idleTimer: null,
    currentPose: { x: 0, y: 0, angle: 0 },
  };

  function edgeMidpoint(r, c, dir) {
    const x0 = c * 100;
    const y0 = r * 100;
    if (dir === "N") return [x0 + 50, y0];
    if (dir === "S") return [x0 + 50, y0 + 100];
    if (dir === "W") return [x0, y0 + 50];
    return [x0 + 100, y0 + 50];
  }

  function apronPoint(r, c, dir, offset = 36) {
    const [mx, my] = edgeMidpoint(r, c, dir);
    if (dir === "N") return [mx, my - offset];
    if (dir === "S") return [mx, my + offset];
    if (dir === "W") return [mx - offset, my];
    return [mx + offset, my];
  }

  function dirBetween(a, b) {
    const dr = b[0] - a[0];
    const dc = b[1] - a[1];
    if (dr === -1 && dc === 0) return "N";
    if (dr === 1 && dc === 0) return "S";
    if (dr === 0 && dc === -1) return "W";
    return "E";
  }

  // Exact SVG quarter-circle sweep flag for directed turn inDir -> outDir
  // Left turns = 0 (CCW), Right turns = 1 (CW) in screen coordinates
  const TURN_SWEEP = {
    "N>E": 0,
    "E>S": 0,
    "S>W": 0,
    "W>N": 0,
    "N>W": 1,
    "W>S": 1,
    "S>E": 1,
    "E>N": 1,
  };

  function traceStartChain() {
    const { puzzle, edges } = state;
    const n = puzzle.size;
    const chain = [[puzzle.start[0], puzzle.start[1]]];
    const seen = new Set([cellKey(puzzle.start[0], puzzle.start[1])]);

    while (true) {
      const [r, c] = chain[chain.length - 1];
      let nextCell = null;
      for (const { dr, dc } of Object.values(DIRS)) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
        const nk = cellKey(nr, nc);
        if (seen.has(nk)) continue;
        if (edges.has(edgeKey([r, c], [nr, nc]))) {
          nextCell = [nr, nc];
          break;
        }
      }
      if (!nextCell) break;
      seen.add(cellKey(nextCell[0], nextCell[1]));
      chain.push(nextCell);
    }
    return chain;
  }

  function buildCenterlinePathD(chain, includeStartApron, includeEndExit) {
    const { puzzle } = state;
    const [sr, sc] = chain[0];
    const [sx, sy] = includeStartApron
      ? apronPoint(sr, sc, puzzle.start_edge, 38)
      : edgeMidpoint(sr, sc, puzzle.start_edge);

    const parts = [`M ${sx} ${sy}`];
    if (includeStartApron) {
      const [emx, emy] = edgeMidpoint(sr, sc, puzzle.start_edge);
      parts.push(`L ${emx} ${emy}`);
    }

    if (chain.length === 1 && !includeEndExit) {
      parts.push(`L ${sc * 100 + 50} ${sr * 100 + 50}`);
      return parts.join(" ");
    }

    for (let i = 0; i < chain.length; i++) {
      const [r, c] = chain[i];
      const inDir = i === 0 ? puzzle.start_edge : dirBetween(chain[i], chain[i - 1]);
      let outDir = null;
      if (i < chain.length - 1) {
        outDir = dirBetween(chain[i], chain[i + 1]);
      } else if (includeEndExit) {
        outDir = puzzle.end_edge;
      }

      if (!outDir) {
        // Stop cleanly at center of the frontier cell
        parts.push(`L ${c * 100 + 50} ${r * 100 + 50}`);
      } else {
        const [ox, oy] = edgeMidpoint(r, c, outDir);
        const turnKey = `${inDir}>${outDir}`;
        if (turnKey in TURN_SWEEP) {
          parts.push(`A 50 50 0 0 ${TURN_SWEEP[turnKey]} ${ox} ${oy}`);
        } else {
          parts.push(`L ${ox} ${oy}`);
        }
      }
    }

    if (includeEndExit) {
      const [er, ec] = chain[chain.length - 1];
      const [ex, ey] = apronPoint(er, ec, puzzle.end_edge, 38);
      parts.push(`L ${ex} ${ey}`);
    }

    return parts.join(" ");
  }

  function samplePoseAt(pathEl, dist, totalLen) {
    const d = Math.max(0, Math.min(totalLen, dist));
    const p = pathEl.getPointAtLength(d);
    const eps = 1.0;
    const pA = pathEl.getPointAtLength(Math.max(0, d - eps));
    const pB = pathEl.getPointAtLength(Math.min(totalLen, d + eps));
    const angle = (Math.atan2(pB.y - pA.y, pB.x - pA.x) * 180) / Math.PI;
    return { x: p.x, y: p.y, angle };
  }

  function applyGroupPose(groupEl, pose) {
    groupEl.setAttribute(
      "transform",
      `translate(${pose.x.toFixed(2)}, ${pose.y.toFixed(2)}) rotate(${pose.angle.toFixed(2)})`
    );
  }

  function spawnSteamPuff(pose, radius = 6.5) {
    const rad = (pose.angle * Math.PI) / 180;
    // Emit from the smokestack (local x=+19, y=0)
    const cx = pose.x + Math.cos(rad) * 19;
    const cy = pose.y + Math.sin(rad) * 19;
    const puff = document.createElementNS(SVG_NS, "circle");
    puff.setAttribute("class", "steam-puff");
    puff.setAttribute("cx", cx.toFixed(1));
    puff.setAttribute("cy", cy.toFixed(1));
    puff.setAttribute("r", String(radius));
    puff.setAttribute("fill", "rgba(255, 255, 255, 0.92)");
    puff.setAttribute("stroke", "rgba(186, 204, 218, 0.65)");
    puff.setAttribute("stroke-width", "1.2");
    steamLayerEl.appendChild(puff);
    setTimeout(() => {
      if (puff.parentNode) puff.parentNode.removeChild(puff);
    }, 980);
  }

  function cancelLocoAnim() {
    if (locoAnim.rafId !== null) {
      cancelAnimationFrame(locoAnim.rafId);
      locoAnim.rafId = null;
    }
  }

  function stopIdleSteam() {
    if (locoAnim.idleTimer !== null) {
      clearInterval(locoAnim.idleTimer);
      locoAnim.idleTimer = null;
    }
  }

  function startIdleSteam() {
    stopIdleSteam();
    locoAnim.idleTimer = setInterval(() => {
      if (!state || locoAnim.rafId !== null) return;
      if (state.status === "playing" || state.status === "won") {
        spawnSteamPuff(locoAnim.currentPose, state.status === "won" ? 6 : 4.5);
      }
    }, 1800);
  }

  function animateAlongPath(fromDist, toDist, durationMs, { showCoach = false, onDone = null } = {}) {
    cancelLocoAnim();
    const totalLen = locoTrackPathEl.getTotalLength();
    const startDist = Math.max(0, Math.min(totalLen, fromDist));
    const endDist = Math.max(0, Math.min(totalLen, toDist));

    if (Math.abs(endDist - startDist) < 0.5 || durationMs <= 0) {
      const pose = samplePoseAt(locoTrackPathEl, endDist, totalLen);
      locoAnim.currentPose = pose;
      locoAnim.lastDist = endDist;
      applyGroupPose(locoGroupEl, pose);
      coachGroupEl.style.display = "none";
      if (onDone) onDone();
      return;
    }

    const startTime = performance.now();
    locoAnim.lastPuffAt = 0;

    function tick(now) {
      const rawT = Math.min(1, (now - startTime) / durationMs);
      // Smooth ease-in-out on victory run, snappy ease-out on step advance
      const eased = showCoach
        ? rawT < 0.08
          ? (rawT / 0.08) * (rawT / 0.08) * 0.08
          : rawT > 0.92
            ? 1 - Math.pow((1 - rawT) / 0.08, 2) * 0.08
            : rawT
        : 1 - Math.pow(1 - rawT, 2.2);

      const d = startDist + (endDist - startDist) * eased;
      const pose = samplePoseAt(locoTrackPathEl, d, totalLen);
      locoAnim.currentPose = pose;
      locoAnim.lastDist = d;
      applyGroupPose(locoGroupEl, pose);

      if (showCoach) {
        const coachDist = d - 56;
        if (coachDist >= 0) {
          coachGroupEl.style.display = "";
          applyGroupPose(coachGroupEl, samplePoseAt(locoTrackPathEl, coachDist, totalLen));
        } else {
          coachGroupEl.style.display = "none";
        }
      } else {
        coachGroupEl.style.display = "none";
      }

      const puffInterval = showCoach ? 150 : 120;
      if (now - locoAnim.lastPuffAt >= puffInterval) {
        locoAnim.lastPuffAt = now;
        spawnSteamPuff(pose, showCoach ? 7 : 5.5);
        if (showCoach) {
          SFX.chuff(true);
        }
      }

      if (rawT < 1) {
        locoAnim.rafId = requestAnimationFrame(tick);
      } else {
        locoAnim.rafId = null;
        if (showCoach) {
          spawnSteamPuff(pose, 8);
          setTimeout(() => spawnSteamPuff(pose, 6.5), 180);
        }
        if (onDone) onDone();
      }
    }

    locoAnim.rafId = requestAnimationFrame(tick);
  }

  function syncLocomotive({ reset = false, animateAdvance = false } = {}) {
    if (!state) return;
    const chain = traceStartChain();
    const chainKey = chain.map(([r, c]) => cellKey(r, c)).join(">");
    const dStr = buildCenterlinePathD(chain, false, false);
    locoTrackPathEl.setAttribute("d", dStr);
    const totalLen = locoTrackPathEl.getTotalLength();

    if (reset) {
      cancelLocoAnim();
      steamLayerEl.innerHTML = "";
      coachGroupEl.style.display = "none";
      const pose = samplePoseAt(locoTrackPathEl, totalLen, totalLen);
      locoAnim.currentPose = pose;
      locoAnim.lastDist = totalLen;
      locoAnim.lastChainKey = chainKey;
      applyGroupPose(locoGroupEl, pose);
      startIdleSteam();
      return;
    }

    if (animateAdvance && chainKey !== locoAnim.lastChainKey) {
      const fromDist = Math.max(0, Math.min(locoAnim.lastDist - 10, totalLen));
      const deltaDist = Math.max(0, totalLen - fromDist);
      locoAnim.lastChainKey = chainKey;
      const duration = Math.min(950, Math.max(240, deltaDist * 3.2));
      SFX.chuff(false);
      animateAlongPath(fromDist, totalLen, duration, { showCoach: false });
    } else if (locoAnim.rafId === null) {
      locoAnim.lastChainKey = chainKey;
      locoAnim.lastDist = totalLen;
      const pose = samplePoseAt(locoTrackPathEl, totalLen, totalLen);
      locoAnim.currentPose = pose;
      applyGroupPose(locoGroupEl, pose);
    }
  }

  function runVictoryTrain({ onDone = null } = {}) {
    if (!state) return;
    const chain = traceStartChain();
    if (chain.length < state.puzzle.solution.length) return;
    const fullD = buildCenterlinePathD(chain, true, true);
    locoTrackPathEl.setAttribute("d", fullD);
    const totalLen = locoTrackPathEl.getTotalLength();
    steamLayerEl.innerHTML = "";

    // Position briefly at Start entrance with a cheerful puff, then chug all the way to Exit!
    const startPose = samplePoseAt(locoTrackPathEl, 12, totalLen);
    applyGroupPose(locoGroupEl, startPose);
    coachGroupEl.style.display = "none";
    spawnSteamPuff(startPose, 7.5);
    SFX.whistle();

    const runMs = Math.max(1800, Math.min(6200, totalLen * 2.5));
    setTimeout(() => {
      if (!state || state.status !== "won") return;
      animateAlongPath(12, totalLen - 8, runMs, { showCoach: true, onDone });
    }, 220);
  }

  function cellKey(r, c) {
    return `${r},${c}`;
  }

  function edgeKey(a, b) {
    const ka = cellKey(a[0], a[1]);
    const kb = cellKey(b[0], b[1]);
    return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
  }

  function buildInitialState(puzzle) {
    const solutionCells = new Set(puzzle.solution.map(([r, c]) => cellKey(r, c)));
    const solutionEdges = new Set();
    for (let i = 0; i < puzzle.solution.length - 1; i++) {
      solutionEdges.add(edgeKey(puzzle.solution[i], puzzle.solution[i + 1]));
    }

    const startKey = cellKey(puzzle.start[0], puzzle.start[1]);
    const endKey = cellKey(puzzle.end[0], puzzle.end[1]);
    const clueCells = new Set(puzzle.clues.map(([r, c]) => cellKey(r, c)));
    const obstacles = new Set((puzzle.obstacles || []).map(([r, c]) => cellKey(r, c)));
    const obstacleKinds = puzzle.obstacle_kinds || {};
    const waterKind = puzzle.water_kind || null;

    // Occupied cells start with S, E, and any interior clues
    const occupied = new Set(clueCells);
    occupied.add(startKey);
    occupied.add(endKey);

    return {
      puzzle,
      solutionCells,
      solutionEdges,
      startKey,
      endKey,
      clueCells,
      obstacles,
      obstacleKinds,
      waterKind,
      scenic: Boolean(puzzle.scenic),
      occupied,
      empty: new Set(),
      edges: new Set(),
      selected: [puzzle.start[0], puzzle.start[1]],
      lives: MAX_LIVES,
      status: "playing", // "playing" | "won" | "lost" | "revealed"
      mapTileIndex: null,
      mapHintUnlocked: false,
      mapHintsUsed: 0,
      mapLostOnce: false,
    };
  }

  function getObstacleKind(key) {
    if (!state || !state.obstacles.has(key)) return null;
    return state.obstacleKinds[key] || state.waterKind || "pond";
  }

  function isWaterKind(kind) {
    return kind === "pond" || kind === "river";
  }

  function obstacleInfoMessage(kind) {
    if (kind === "river") return "Winding river — Bella's Loco cannot cross water!";
    if (kind === "pond") return "Sparkling pond — Bella's Loco cannot cross water!";
    if (kind === "cottage") return "Countryside cottage — tracks must go around the village!";
    if (kind === "mountain") return "Mountain peak — too steep for Bella's Loco!";
    if (kind === "trees") return "Pine woodland — keep the forest green and go around!";
    return "Obstacle — Bella's Loco cannot cross this square!";
  }

  function playObstacleBump(kind, action = "track") {
    if (isWaterKind(kind)) {
      SFX.splash();
      setFeedback(
        action === "x"
          ? `That's ${kind === "river" ? "a river" : "a pond"} — already uncrossable!`
          : `Splash! Bella's Loco cannot cross the ${kind === "river" ? "river" : "water"}.`
      );
      return;
    }
    SFX.markX();
    if (action === "x") {
      const noun =
        kind === "cottage" ? "a cottage" : kind === "mountain" ? "a mountain" : "woodland";
      setFeedback(`That's ${noun} — already uncrossable!`);
    } else {
      setFeedback(obstacleInfoMessage(kind));
    }
  }

  function getCellConnections(r, c) {
    const { puzzle, startKey, endKey, edges } = state;
    const key = cellKey(r, c);
    const conns = new Set();

    if (key === startKey) conns.add(puzzle.start_edge);
    if (key === endKey) conns.add(puzzle.end_edge);

    for (const [dir, { dr, dc }] of Object.entries(DIRS)) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= puzzle.size || nc < 0 || nc >= puzzle.size) continue;
      if (edges.has(edgeKey([r, c], [nr, nc]))) {
        conns.add(dir);
      }
    }
    return conns;
  }

  function setFeedback(text, tone = "neutral") {
    feedbackEl.textContent = text;
    feedbackEl.className = "feedback" + (tone === "error" ? " error" : tone === "ok" ? " ok" : "");
  }

  function flashWrongCell(r, c) {
    const cellEl = boardEl.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
    if (cellEl) {
      cellEl.classList.remove("wrong-flash");
      void cellEl.offsetWidth;
      cellEl.classList.add("wrong-flash");
    }
    livesEl.classList.remove("shake");
    void livesEl.offsetWidth;
    livesEl.classList.add("shake");
  }

  function applyWrongChoice(r, c, message) {
    state.lives = Math.max(0, state.lives - 1);
    renderHud();
    flashWrongCell(r, c);

    if (state.lives === 0) {
      state.status = "lost";
      pauseTimer();
      SFX.outOfSteam();
      if (state.mapTileIndex !== null) {
        onMapTileOutOfLives();
      } else {
        setFeedback(`${message} No lives left.`, "error");
      }
      renderBanner();
    } else {
      SFX.wrong();
      const unit = state.lives === 1 ? "life" : "lives";
      setFeedback(`${message} (${state.lives} ${unit} remaining)`, "error");
    }
  }

  function isFreePlay() {
    return playMode === "free";
  }

  function isFreePlayComplete() {
    const { puzzle, occupied, edges, obstacles, clueCells } = state;
    const n = puzzle.size;
    const targetTotal = puzzle.row_counts.reduce((a, b) => a + b, 0);
    if (occupied.size !== targetTotal) return false;

    for (const cl of clueCells) {
      if (!occupied.has(cl)) return false;
    }

    const rowCnt = Array(n).fill(0);
    const colCnt = Array(n).fill(0);
    for (const k of occupied) {
      if (obstacles.has(k)) return false;
      const [r, c] = k.split(",").map(Number);
      rowCnt[r]++;
      colCnt[c]++;
      if (getCellConnections(r, c).size !== 2) return false;
    }
    for (let i = 0; i < n; i++) {
      if (rowCnt[i] !== puzzle.row_counts[i] || colCnt[i] !== puzzle.col_counts[i]) {
        return false;
      }
    }

    // Confirm one single continuous simple path from S to E visiting every occupied cell
    const chain = traceStartChain();
    if (chain.length !== targetTotal) return false;
    const last = chain[chain.length - 1];
    if (last[0] !== puzzle.end[0] || last[1] !== puzzle.end[1]) return false;
    return edges.size === targetTotal - 1;
  }

  function checkVictory() {
    const solved = isFreePlay()
      ? isFreePlayComplete()
      : state.edges.size === state.solutionEdges.size;

    if (solved) {
      state.status = "won";
      const timeStr = timerState.enabled ? formatDuration(getTimerElapsedMs()) : null;
      pauseTimer();
      markCurrentPuzzleSolved(timeStr);
      const timeSuffix = timeStr ? ` in ${timeStr}` : "";
      if (state.mapTileIndex !== null) {
        onMapTileSolved(timeSuffix);
      } else if (isFreePlay()) {
        setFeedback(`Track complete${timeSuffix} in Free Play! Watch Bella's Loco roll!`, "ok");
      } else {
        const unit = state.lives === 1 ? "life" : "lives";
        setFeedback(`Track complete${timeSuffix} with ${state.lives} ${unit} remaining!`, "ok");
      }
      renderBanner();
      const wonState = state;
      const isMapTile = state.mapTileIndex !== null;
      runVictoryTrain({
        onDone: isMapTile
          ? () => {
              setTimeout(() => {
                if (state === wonState && state.status === "won" && !mapViewOpen) {
                  const allDone = Boolean(
                    railwayMap && railwayMap.tiles.every((t) => t.solved && t.solution)
                  );
                  showMapView({ autoRunFinale: allDone });
                }
              }, 650);
            }
          : null,
      });
      return true;
    }

    if (!isFreePlay() && state.occupied.size === state.solutionCells.size) {
      setFeedback(
        isTouchUI
          ? "All track squares found — drag between track squares to connect the remaining rails."
          : "All track squares found — drag or use Shift + Arrows to connect the remaining rails.",
        "ok"
      );
    }
    return false;
  }

  function updateSelectionHighlight() {
    const prev = boardEl.querySelector(".cell.selected");
    if (prev) prev.classList.remove("selected");
    if (state && state.selected) {
      const [sr, sc] = state.selected;
      const next = boardEl.querySelector(`.cell[data-r="${sr}"][data-c="${sc}"]`);
      if (next) next.classList.add("selected");
    }
  }

  function selectCell(r, c) {
    state.selected = [r, c];
    updateSelectionHighlight();
    if (state.status === "playing") {
      const key = cellKey(r, c);
      if (state.obstacles.has(key)) {
        setFeedback(obstacleInfoMessage(getObstacleKind(key)));
      } else if (state.occupied.has(key)) {
        const conns = getCellConnections(r, c);
        if (conns.size < 2) {
          setFeedback(
            isTouchUI
              ? "Track square — drag onto a neighbor to lay rails."
              : "Track square — drag to a neighbor or press Shift + ↑ ↓ ← → to extend."
          );
        } else {
          setFeedback(
            isTouchUI
              ? "Track complete in this square."
              : "Track complete in this square — click another square or use arrows to move."
          );
        }
      } else if (state.empty.has(key)) {
        setFeedback(
          isFreePlay()
            ? isTouchUI
              ? "Marked empty (×). Use Tap: Empty or Tap: Track to remove it."
              : "Marked empty (×). Use a Tap mode or Backspace to remove it."
            : "Marked not occupied (×)."
        );
      } else {
        setFeedback(
          isTouchUI
            ? "Empty grass — choose Tap: Track or Tap: Empty below to mark it."
            : "Empty grass — press Y (Track), X / Right-Click (Empty), or use the Tap buttons below."
        );
      }
    }
  }

  function removeAtCell(r, c) {
    if (!state || state.status !== "playing" || !isFreePlay()) return false;
    const key = cellKey(r, c);
    const n = state.puzzle.size;

    if (state.empty.has(key)) {
      state.empty.delete(key);
      SFX.remove();
      renderBoard();
      setFeedback("Removed empty mark (×).");
      return true;
    }

    if (state.occupied.has(key)) {
      const isLocked = key === state.startKey || key === state.endKey || state.clueCells.has(key);
      let removedEdge = false;
      for (const { dr, dc } of Object.values(DIRS)) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
        const eKey = edgeKey([r, c], [nr, nc]);
        if (state.edges.has(eKey)) {
          state.edges.delete(eKey);
          removedEdge = true;
        }
      }
      if (!isLocked) {
        state.occupied.delete(key);
        SFX.remove();
        renderBoard();
        renderHud();
        setFeedback("Removed track piece.");
        return true;
      }
      if (removedEdge) {
        SFX.remove();
        renderBoard();
        renderHud();
        setFeedback("Disconnected track from station/clue.");
        return true;
      }
      return false;
    }
    return false;
  }

  function markNotOccupied() {
    if (!state || state.status !== "playing" || !state.selected) return;
    const [r, c] = state.selected;
    const key = cellKey(r, c);

    if (state.obstacles.has(key)) {
      playObstacleBump(getObstacleKind(key), "x");
      return;
    }

    if (isFreePlay()) {
      if (state.empty.has(key)) {
        removeAtCell(r, c);
        return;
      }
      if (state.occupied.has(key)) {
        const isLocked = key === state.startKey || key === state.endKey || state.clueCells.has(key);
        if (isLocked) {
          setFeedback("Start, Exit, and clue squares cannot be marked empty.");
          return;
        }
        removeAtCell(r, c);
      }
      state.empty.add(key);
      SFX.markX();
      renderBoard();
      setFeedback("Marked not occupied (×).", "ok");
      return;
    }

    if (state.empty.has(key)) {
      setFeedback("Cell is already marked not occupied.");
      return;
    }
    if (state.occupied.has(key)) {
      setFeedback("That cell already has track in it.");
      return;
    }

    if (!state.solutionCells.has(key)) {
      state.empty.add(key);
      SFX.markX();
      renderBoard();
      setFeedback("Marked not occupied (×).", "ok");
    } else {
      applyWrongChoice(r, c, "Wrong choice! That cell has track.");
    }
  }

  function markOccupied() {
    if (!state || state.status !== "playing" || !state.selected) return;
    const [r, c] = state.selected;
    const key = cellKey(r, c);

    if (state.obstacles.has(key)) {
      playObstacleBump(getObstacleKind(key), "track");
      return;
    }

    if (isFreePlay()) {
      if (state.occupied.has(key)) {
        removeAtCell(r, c);
        return;
      }
      state.empty.delete(key);
      state.occupied.add(key);
      SFX.markY();
      renderBoard();
      renderHud();
      if (!checkVictory()) {
        setFeedback(
          isTouchUI
            ? "Marked track — drag from here to lay rails, or tap again in Tap mode to remove."
            : "Marked track — drag or use Shift + Arrows to lay rails; use Tap mode or Backspace to remove.",
          "ok"
        );
      }
      return;
    }

    if (state.occupied.has(key)) {
      setFeedback(
        isTouchUI
          ? "Already marked track — drag onto a neighbor to lay rails."
          : "Already marked track — drag or use Shift + Arrows to extend rails."
      );
      return;
    }
    if (state.empty.has(key)) {
      setFeedback("That square is already marked empty.");
      return;
    }

    if (state.solutionCells.has(key)) {
      state.occupied.add(key);
      SFX.markY();
      renderBoard();
      renderHud();
      if (!checkVictory()) {
        setFeedback(
          isTouchUI
            ? "Marked track — drag from here to lay rails."
            : "Marked track — drag or press Shift + ↑ ↓ ← → to lay rails from here.",
          "ok"
        );
      }
    } else {
      applyWrongChoice(r, c, "Wrong choice! That square is empty.");
    }
  }

  function moveSelection(dir) {
    if (!state || !state.selected) return;
    const [r, c] = state.selected;
    const { dr, dc } = DIRS[dir];
    const nr = r + dr;
    const nc = c + dc;
    const n = state.puzzle.size;

    if (nr < 0 || nr >= n || nc < 0 || nc >= n) {
      return;
    }
    selectCell(nr, nc);
  }

  function extendTrack(dir) {
    if (!state || state.status !== "playing" || !state.selected) return;
    const [r, c] = state.selected;
    const { dr, dc } = DIRS[dir];
    const nr = r + dr;
    const nc = c + dc;
    const n = state.puzzle.size;

    if (nr < 0 || nr >= n || nc < 0 || nc >= n) {
      setFeedback("Board edge — cannot extend outside the grid.");
      return;
    }

    const key = cellKey(r, c);
    const nextKey = cellKey(nr, nc);
    const eKey = edgeKey([r, c], [nr, nc]);

    if (state.obstacles.has(nextKey)) {
      playObstacleBump(getObstacleKind(nextKey), "track");
      return;
    }

    if (!state.occupied.has(key)) {
      setFeedback(
        isTouchUI
          ? "No track in this square — start dragging from a track square or mark it with Tap: Track."
          : "No track in this square — move to a track square or press Y to mark it first."
      );
      return;
    }

    // If this track segment already exists, follow it without penalty
    if (state.edges.has(eKey)) {
      selectCell(nr, nc);
      return;
    }

    const conns = getCellConnections(r, c);
    if (conns.size >= 2) {
      setFeedback("Track in this square is already complete.");
      return;
    }

    if (isFreePlay()) {
      const nextConns = getCellConnections(nr, nc);
      if (nextConns.size >= 2) {
        setFeedback(
          isTouchUI
            ? "That square already has a full track — switch to a Tap mode to remove it first."
            : "That square already has a full track — switch to a Tap mode or press Backspace to remove it first."
        );
        return;
      }
      state.empty.delete(nextKey);
      state.edges.add(eKey);
      state.occupied.add(nextKey);
      state.selected = [nr, nc];
      SFX.trackLay();
      renderBoard();
      renderHud();
      if (!checkVictory()) {
        setFeedback(
          isTouchUI
            ? "Track placed! Switch to Tap: Track or Tap: Empty to remove pieces."
            : "Track placed! Switch to a Tap mode (or press Backspace) to remove pieces.",
          "ok"
        );
      }
      return;
    }

    if (state.solutionEdges.has(eKey)) {
      state.edges.add(eKey);
      state.occupied.add(nextKey);
      state.selected = [nr, nc];
      SFX.trackLay();
      renderBoard();
      renderHud();
      if (!checkVictory()) {
        syncLocomotive({ animateAdvance: true });
        const nextConns = getCellConnections(nr, nc);
        if (nextConns.size < 2) {
          setFeedback(
            isTouchUI
              ? "Track extended! Keep dragging along the rails."
              : "Track extended! Keep dragging or pressing Shift + Arrows.",
            "ok"
          );
        } else {
          setFeedback("Track segment connected!", "ok");
        }
      }
    } else {
      applyWrongChoice(r, c, "Wrong direction! Track does not go that way.");
    }
  }

  function revealSolution() {
    if (!state) return;
    state.occupied = new Set(state.solutionCells);
    state.edges = new Set(state.solutionEdges);
    state.empty = new Set();
    for (let r = 0; r < state.puzzle.size; r++) {
      for (let c = 0; c < state.puzzle.size; c++) {
        const k = cellKey(r, c);
        if (!state.solutionCells.has(k) && !state.obstacles.has(k)) {
          state.empty.add(k);
        }
      }
    }
    state.status = "revealed";
    pauseTimer();
    renderAll();
    updateMapPlayBar();
    syncLocomotive({ reset: true });
    setFeedback("Solution revealed. Start a New Puzzle or Restart to try again.");
  }

  function restartPuzzle() {
    if (!state) return;
    const prevMapIdx = state.mapTileIndex;
    const prevHintUnlocked = state.mapHintUnlocked;
    const prevHintsUsed = state.mapHintsUsed;
    const prevLostOnce = state.mapLostOnce;
    state = buildInitialState(state.puzzle);
    state.mapTileIndex = prevMapIdx;
    state.mapHintUnlocked = prevHintUnlocked;
    state.mapHintsUsed = prevHintsUsed;
    state.mapLostOnce = prevLostOnce;
    renderAll();
    updateMapPlayBar();
    syncLocomotive({ reset: true });
    resetTimerForPuzzle();
    setFeedback(
      isTouchUI
        ? "Puzzle restarted. Drag from a track square, or use Tap: Track / Tap: Empty below."
        : "Puzzle restarted. Drag or use Shift + Arrows to lay track; Y = Track, X = Empty."
    );
  }

  // ---- SVG Track Geometry (100x100 cell coordinate space) ----

  function sleeperLine(x1, y1, x2, y2) {
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#8c5a3c" stroke-width="5.5" stroke-linecap="round"/>`;
  }

  function arcSleepers(cx, cy, startDeg, endDeg, count = 4) {
    let out = "";
    for (let i = 0; i < count; i++) {
      const deg = startDeg + ((i + 0.5) / count) * (endDeg - startDeg);
      const rad = (deg * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      out += sleeperLine(cx + 31 * cos, cy + 31 * sin, cx + 69 * cos, cy + 69 * sin);
    }
    return out;
  }

  function railStroke(d) {
    return (
      `<path d="${d}" fill="none" stroke="#334155" stroke-width="4.8" stroke-linecap="butt"/>` +
      `<path d="${d}" fill="none" stroke="#cbd5e1" stroke-width="1.4" stroke-linecap="butt"/>`
    );
  }

  function renderStraight(vertical) {
    const sleepers = [];
    for (const pos of [10, 30, 50, 70, 90]) {
      sleepers.push(
        vertical
          ? sleeperLine(31, pos, 69, pos)
          : sleeperLine(pos, 31, pos, 69)
      );
    }
    const ballast = vertical
      ? `<line x1="50" y1="0" x2="50" y2="100" stroke="#dfd4c0" stroke-width="34"/>`
      : `<line x1="0" y1="50" x2="100" y2="50" stroke="#dfd4c0" stroke-width="34"/>`;
    const r1 = vertical ? "M 40 0 L 40 100" : "M 0 40 L 100 40";
    const r2 = vertical ? "M 60 0 L 60 100" : "M 0 60 L 100 60";
    return ballast + sleepers.join("") + railStroke(r1) + railStroke(r2);
  }

  function renderCurve(pairKey) {
    // Curves around the shared corner so rails always hit 40 & 60 on each edge
    const specs = {
      EN: {
        cx: 100, cy: 0, startDeg: 180, endDeg: 90,
        mid: "M 50 0 A 50 50 0 0 0 100 50",
        inner: "M 60 0 A 40 40 0 0 0 100 40",
        outer: "M 40 0 A 60 60 0 0 0 100 60",
      },
      NW: {
        cx: 0, cy: 0, startDeg: 0, endDeg: 90,
        mid: "M 50 0 A 50 50 0 0 1 0 50",
        inner: "M 40 0 A 40 40 0 0 1 0 40",
        outer: "M 60 0 A 60 60 0 0 1 0 60",
      },
      ES: {
        cx: 100, cy: 100, startDeg: 180, endDeg: 270,
        mid: "M 50 100 A 50 50 0 0 1 100 50",
        inner: "M 60 100 A 40 40 0 0 1 100 60",
        outer: "M 40 100 A 60 60 0 0 1 100 40",
      },
      SW: {
        cx: 0, cy: 100, startDeg: 0, endDeg: -90,
        mid: "M 50 100 A 50 50 0 0 0 0 50",
        inner: "M 40 100 A 40 40 0 0 0 0 60",
        outer: "M 60 100 A 60 60 0 0 0 0 40",
      },
    };
    const s = specs[pairKey];
    const ballast = `<path d="${s.mid}" fill="none" stroke="#dfd4c0" stroke-width="34"/>`;
    const sleepers = arcSleepers(s.cx, s.cy, s.startDeg, s.endDeg, 4);
    return ballast + sleepers + railStroke(s.inner) + railStroke(s.outer);
  }

  function renderStub(dir, hubColor) {
    let ballast = "";
    let sleepers = "";
    let r1 = "";
    let r2 = "";
    if (dir === "N") {
      ballast = `<line x1="50" y1="0" x2="50" y2="52" stroke="#dfd4c0" stroke-width="34" stroke-linecap="round"/>`;
      sleepers = sleeperLine(31, 12, 69, 12) + sleeperLine(31, 32, 69, 32);
      r1 = "M 40 0 L 40 50";
      r2 = "M 60 0 L 60 50";
    } else if (dir === "S") {
      ballast = `<line x1="50" y1="48" x2="50" y2="100" stroke="#dfd4c0" stroke-width="34" stroke-linecap="round"/>`;
      sleepers = sleeperLine(31, 68, 69, 68) + sleeperLine(31, 88, 69, 88);
      r1 = "M 40 50 L 40 100";
      r2 = "M 60 50 L 60 100";
    } else if (dir === "W") {
      ballast = `<line x1="0" y1="50" x2="52" y2="50" stroke="#dfd4c0" stroke-width="34" stroke-linecap="round"/>`;
      sleepers = sleeperLine(12, 31, 12, 69) + sleeperLine(32, 31, 32, 69);
      r1 = "M 0 40 L 50 40";
      r2 = "M 0 60 L 50 60";
    } else {
      ballast = `<line x1="48" y1="50" x2="100" y2="50" stroke="#dfd4c0" stroke-width="34" stroke-linecap="round"/>`;
      sleepers = sleeperLine(68, 31, 68, 69) + sleeperLine(88, 31, 88, 69);
      r1 = "M 50 40 L 100 40";
      r2 = "M 50 60 L 100 60";
    }
    const hub =
      `<circle cx="50" cy="50" r="14" fill="${hubColor}" stroke="#ffffff" stroke-width="2.5"/>` +
      `<circle cx="50" cy="50" r="5" fill="#ffffff"/>`;
    return ballast + sleepers + railStroke(r1) + railStroke(r2) + hub;
  }

  function renderOccupiedMarker(isClue) {
    const ringColor = isClue ? "#b45309" : "#1d6f5f";
    return (
      `<circle cx="50" cy="50" r="22" fill="#e6dac3" stroke="${ringColor}" stroke-width="2.5" stroke-dasharray="${isClue ? "" : "5 4"}"/>` +
      sleeperLine(37, 42, 63, 42) +
      sleeperLine(37, 58, 63, 58) +
      `<circle cx="50" cy="50" r="7" fill="${ringColor}"/>`
    );
  }

  function renderEmptyCross() {
    return (
      `<line x1="33" y1="33" x2="67" y2="67" stroke="#5b7345" stroke-width="5" stroke-linecap="round"/>` +
      `<line x1="67" y1="33" x2="33" y2="67" stroke="#5b7345" stroke-width="5" stroke-linecap="round"/>`
    );
  }

  function renderMeadowDetail(r, c) {
    const seed = state?.puzzle?.seed || 1;
    const h = ((r * 37 + c * 73 + seed * 17) >>> 0) % 11;
    if (h === 0 || h === 4) {
      return `<g opacity="0.58" stroke="#78a64c" stroke-width="2.4" stroke-linecap="round" fill="none">
        <path d="M74 86 Q72 78 68 74"/>
        <path d="M78 86 Q79 76 79 72"/>
        <path d="M82 86 Q85 78 89 75"/>
      </g>`;
    }
    if (h === 2) {
      return `<g opacity="0.52" stroke="#78a64c" stroke-width="2.2" stroke-linecap="round" fill="none">
        <path d="M16 26 Q14 19 11 16"/>
        <path d="M20 26 Q21 18 22 14"/>
        <path d="M24 26 Q26 20 29 18"/>
      </g>`;
    }
    if (h === 7) {
      return `<g opacity="0.85">
        <circle cx="19" cy="80" r="2.6" fill="#ffffff"/>
        <circle cx="24" cy="80" r="2.6" fill="#ffffff"/>
        <circle cx="21.5" cy="77.5" r="2.6" fill="#ffffff"/>
        <circle cx="21.5" cy="82.5" r="2.6" fill="#ffffff"/>
        <circle cx="21.5" cy="80" r="2.1" fill="#f4c430"/>
      </g>`;
    }
    if (h === 9) {
      return `<g opacity="0.8">
        <circle cx="79" cy="20" r="2.5" fill="#fde047"/>
        <circle cx="83" cy="20" r="2.5" fill="#fde047"/>
        <circle cx="81" cy="18" r="2.5" fill="#fde047"/>
        <circle cx="81" cy="22" r="2.5" fill="#fde047"/>
        <circle cx="81" cy="20" r="1.7" fill="#d97706"/>
      </g>`;
    }
    return "";
  }

  function artAssetUrl(artKey, fallbackFile) {
    if (window.TRAX_ART && window.TRAX_ART[artKey]) {
      return window.TRAX_ART[artKey];
    }
    return fallbackFile;
  }

  function renderWaterTile(r, c, waterKind) {
    const n = state.puzzle.size;
    const isRiver = waterKind === "river";
    const hasWater = (rr, cc) => {
      if (rr < 0 || rr >= n || cc < 0 || cc >= n) {
        return isRiver; // let rivers flow cleanly off the board border
      }
      const nk = cellKey(rr, cc);
      return state.obstacles.has(nk) && isWaterKind(getObstacleKind(nk));
    };

    const connN = hasWater(r - 1, c);
    const connS = hasWater(r + 1, c);
    const connW = hasWater(r, c - 1);
    const connE = hasWater(r, c + 1);

    const bankR = isRiver ? 41 : 45;
    const waterR = isRiver ? 34 : 39;
    const bankW = isRiver ? 74 : 82;
    const waterW = isRiver ? 60 : 68;

    // Sandy/mossy shoreline halo layer + sparkling blue water layer merged across neighbors
    let banks = `<circle cx="50" cy="50" r="${bankR}" fill="#dbe7b6"/>`;
    let foam = `<circle cx="50" cy="50" r="${waterR + 3}" fill="#a5dcf6"/>`;
    let water = `<circle cx="50" cy="50" r="${waterR}" fill="#48a3db"/>`;

    const addArm = (x1, y1, x2, y2) => {
      banks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#dbe7b6" stroke-width="${bankW}" stroke-linecap="butt"/>`;
      foam += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#a5dcf6" stroke-width="${waterW + 6}" stroke-linecap="butt"/>`;
      water += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#48a3db" stroke-width="${waterW}" stroke-linecap="butt"/>`;
    };

    if (connN) addArm(50, 50, 50, 0);
    if (connS) addArm(50, 50, 50, 100);
    if (connW) addArm(50, 50, 0, 50);
    if (connE) addArm(50, 50, 100, 50);

    const ripples = `
      <g class="water-ripple" stroke="rgba(255, 255, 255, 0.72)" stroke-width="2.4" stroke-linecap="round" fill="none">
        <path d="M31 41 Q38 37 45 41"/>
        <path d="M54 61 Q61 57 68 61"/>
      </g>
    `;

    const obsList = state.puzzle.obstacles || [];
    const firstPond = obsList.find(([or, oc]) => getObstacleKind(cellKey(or, oc)) === "pond");
    const isFirstPond = firstPond && firstPond[0] === r && firstPond[1] === c;
    const seed = state?.puzzle?.seed || 1;
    const h = ((r * 29 + c * 53 + seed * 13) >>> 0) % 5;

    let charm = "";
    if (isFirstPond && !isRiver) {
      charm = `
        <g class="duck-bob">
          <ellipse cx="52" cy="56" rx="12" ry="7.5" fill="#facc15" stroke="#b45309" stroke-width="1.4"/>
          <circle cx="43" cy="48" r="6" fill="#facc15" stroke="#b45309" stroke-width="1.4"/>
          <path d="M37 48 L32 50 L37.5 51.5 Z" fill="#ea580c"/>
          <circle cx="41.5" cy="46.8" r="1.2" fill="#1e293b"/>
          <path d="M51 54 Q56 52 59 56" fill="none" stroke="#eab308" stroke-width="1.6" stroke-linecap="round"/>
        </g>
      `;
    } else if (h === 1 || h === 3) {
      charm = `
        <g>
          <path d="M58 46 A11 11 0 1 1 48 36 L50 47 Z" fill="#4f9d53" stroke="#2f6f35" stroke-width="1.2"/>
          <circle cx="51" cy="44" r="3.4" fill="#fbcfe8"/>
          <circle cx="51" cy="44" r="1.5" fill="#f59e0b"/>
        </g>
      `;
    }

    return banks + foam + water + ripples + charm;
  }

  function renderCottageTile(r, c) {
    const seed = state?.puzzle?.seed || 1;
    const variant = ((r * 19 + c * 31 + seed * 7) >>> 0) % 3;
    const roofFill = variant === 0 ? "#c54b32" : variant === 1 ? "#b85d28" : "#566a82";
    const roofStroke = variant === 0 ? "#7c2d12" : variant === 1 ? "#78350f" : "#334155";
    const wallFill = variant === 2 ? "#f6efe0" : "#fcf5e3";

    return `
      <g>
        <ellipse cx="50" cy="83" rx="34" ry="10" fill="rgba(54, 83, 20, 0.24)"/>
        <ellipse cx="42" cy="85" rx="8" ry="4" fill="#dfd4be"/>
        <rect x="63" y="21" width="9" height="19" rx="1.5" fill="#9a4633" stroke="#6b2d1f" stroke-width="1.5"/>
        <circle class="chimney-puff" cx="68" cy="15" r="4.5" fill="rgba(255, 255, 255, 0.88)"/>
        <rect x="24" y="48" width="52" height="33" rx="2.5" fill="${wallFill}" stroke="#8c7355" stroke-width="2"/>
        <polygon points="15,51 50,22 85,51" fill="${roofFill}" stroke="${roofStroke}" stroke-width="2.4" stroke-linejoin="round"/>
        <line x1="25" y1="45" x2="75" y2="45" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
        <path d="M35 81 L35 63 A7 7 0 0 1 49 63 L49 81 Z" fill="#8b5a2b" stroke="#5c391a" stroke-width="1.8"/>
        <circle cx="45.5" cy="70" r="1.4" fill="#f5d896"/>
        <rect x="55" y="57" width="14" height="13" rx="2" fill="#fde68a" stroke="#7c5634" stroke-width="1.8"/>
        <line x1="62" y1="57" x2="62" y2="70" stroke="#7c5634" stroke-width="1.3"/>
        <line x1="55" y1="63.5" x2="69" y2="63.5" stroke="#7c5634" stroke-width="1.3"/>
        <circle cx="21" cy="79" r="7" fill="#539344" stroke="#2f6629" stroke-width="1.5"/>
        <circle cx="79" cy="79" r="6.5" fill="#4c8c3e" stroke="#2f6629" stroke-width="1.5"/>
      </g>
    `;
  }

  function renderMountainTile(r, c) {
    const seed = state?.puzzle?.seed || 1;
    const flip = ((r * 23 + c * 41 + seed) >>> 0) % 2 === 1;
    const gAttr = flip ? ` transform="translate(100, 0) scale(-1, 1)"` : "";

    return `
      <g${gAttr}>
        <ellipse cx="50" cy="84" rx="39" ry="9" fill="rgba(54, 83, 20, 0.22)"/>
        <polygon points="44,83 70,35 92,83" fill="#7c90a6" stroke="#475569" stroke-width="2" stroke-linejoin="round"/>
        <polygon points="70,35 61,51 67,49 71,53 76,48 79,52" fill="#f8fafc"/>
        <polygon points="10,84 44,18 78,84" fill="#5d738b" stroke="#334155" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="10,84 44,18 44,84" fill="#748ca6" opacity="0.58"/>
        <polygon points="44,18 32,42 39,39 44,44 50,39 56,42" fill="#ffffff" stroke="#cbd5e1" stroke-width="1" stroke-linejoin="round"/>
        <polygon points="18,84 25,65 32,84" fill="#2e6f40" stroke="#1b4d2b" stroke-width="1.3" stroke-linejoin="round"/>
        <polygon points="74,84 80,69 86,84" fill="#377d49" stroke="#1b4d2b" stroke-width="1.3" stroke-linejoin="round"/>
      </g>
    `;
  }

  function renderTreesTile(r, c) {
    const seed = state?.puzzle?.seed || 1;
    const flip = ((r * 17 + c * 37 + seed) >>> 0) % 2 === 1;
    const gAttr = flip ? ` transform="translate(100, 0) scale(-1, 1)"` : "";

    return `
      <g${gAttr}>
        <ellipse cx="50" cy="83" rx="35" ry="9" fill="rgba(45, 76, 26, 0.26)"/>
        <rect x="27" y="64" width="6" height="16" rx="1.5" fill="#7c4f2b"/>
        <polygon points="14,68 30,36 46,68" fill="#3b8347" stroke="#22572d" stroke-width="1.7" stroke-linejoin="round"/>
        <polygon points="18,52 30,27 42,52" fill="#4b9956" stroke="#22572d" stroke-width="1.6" stroke-linejoin="round"/>
        <rect x="67" y="65" width="6" height="15" rx="1.5" fill="#7c4f2b"/>
        <polygon points="54,69 70,39 86,69" fill="#2f743c" stroke="#1d4d27" stroke-width="1.7" stroke-linejoin="round"/>
        <polygon points="58,54 70,31 82,54" fill="#3e8c4c" stroke="#1d4d27" stroke-width="1.6" stroke-linejoin="round"/>
        <rect x="46.5" y="68" width="7" height="16" rx="1.5" fill="#6b4222"/>
        <polygon points="29,73 50,35 71,73" fill="#286b37" stroke="#184723" stroke-width="1.9" stroke-linejoin="round"/>
        <polygon points="34,56 50,24 66,56" fill="#368446" stroke="#184723" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="39,39 50,16 61,39" fill="#489e57" stroke="#184723" stroke-width="1.6" stroke-linejoin="round"/>
      </g>
    `;
  }

  function buildCellSvg(r, c) {
    const key = cellKey(r, c);
    if (state.obstacles.has(key)) {
      const kind = getObstacleKind(key);
      if (isWaterKind(kind)) {
        return `<svg viewBox="0 0 100 100">${renderWaterTile(r, c, kind)}</svg>`;
      }
      if (kind === "cottage") {
        return `<svg viewBox="0 0 100 100">${renderCottageTile(r, c)}</svg>`;
      }
      if (kind === "mountain") {
        return `<svg viewBox="0 0 100 100">${renderMountainTile(r, c)}</svg>`;
      }
      return `<svg viewBox="0 0 100 100">${renderTreesTile(r, c)}</svg>`;
    }
    const meadow = renderMeadowDetail(r, c);
    if (state.empty.has(key)) {
      return `<svg viewBox="0 0 100 100">${meadow}${renderEmptyCross()}</svg>`;
    }
    if (!state.occupied.has(key)) {
      return meadow ? `<svg viewBox="0 0 100 100">${meadow}</svg>` : "";
    }

    const conns = Array.from(getCellConnections(r, c)).sort();
    let inner = "";

    if (conns.length === 0) {
      inner = renderOccupiedMarker(state.clueCells.has(key));
    } else if (conns.length === 1) {
      const hubColor =
        key === state.startKey ? "#15803d" : key === state.endKey ? "#b45309" : "#1d6f5f";
      inner = renderStub(conns[0], hubColor);
    } else if (conns.length === 2) {
      const pair = conns.join("");
      if (pair === "NS") {
        inner = renderStraight(true);
      } else if (pair === "EW") {
        inner = renderStraight(false);
      } else {
        inner = renderCurve(pair);
      }
    }

    return `<svg viewBox="0 0 100 100">${meadow}${inner}</svg>`;
  }

  function buildApronStubSvg(edgeSide) {
    if (edgeSide === "N" || edgeSide === "S") {
      const y1 = edgeSide === "N" ? 50 : 0;
      const y2 = edgeSide === "N" ? 100 : 50;
      return `<svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <line x1="40" y1="${y1}" x2="40" y2="${y2}" stroke="#334155" stroke-width="3.5" vector-effect="non-scaling-stroke"/>
        <line x1="60" y1="${y1}" x2="60" y2="${y2}" stroke="#334155" stroke-width="3.5" vector-effect="non-scaling-stroke"/>
      </svg>`;
    }
    const x1 = edgeSide === "W" ? 50 : 0;
    const x2 = edgeSide === "W" ? 100 : 50;
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="none">
      <line x1="${x1}" y1="40" x2="${x2}" y2="40" stroke="#334155" stroke-width="3.5" vector-effect="non-scaling-stroke"/>
      <line x1="${x1}" y1="60" x2="${x2}" y2="60" stroke="#334155" stroke-width="3.5" vector-effect="non-scaling-stroke"/>
    </svg>`;
  }

  // ---- Rendering ----

  function heartSvg(isFull) {
    const path =
      "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z";
    if (isFull) {
      return `<svg class="heart-svg" viewBox="0 0 24 24" aria-hidden="true">
        <path d="${path}" fill="#e11d48" stroke="#be123c" stroke-width="1.2"/>
        <path d="M7.6 6.2c-1.3 0-2.4 1-2.5 2.4" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.6" stroke-linecap="round"/>
      </svg>`;
    }
    return `<svg class="heart-svg" viewBox="0 0 24 24" aria-hidden="true">
      <path d="${path}" fill="none" stroke="#c4b9a8" stroke-width="1.8" stroke-linejoin="round"/>
    </svg>`;
  }

  function renderHud() {
    livesEl.innerHTML = "";
    const heartsToFill = isFreePlay() ? MAX_LIVES : state.lives;
    livesEl.setAttribute(
      "aria-label",
      isFreePlay()
        ? "Switch to 3 Lives mode"
        : `${state.lives} of ${MAX_LIVES} lives remaining`
    );
    for (let i = 0; i < MAX_LIVES; i++) {
      const isFull = i < heartsToFill;
      const span = document.createElement("span");
      span.className = "heart " + (isFull ? "full" : "lost");
      span.innerHTML = heartSvg(isFull);
      livesEl.appendChild(span);
    }

    const lvl = state.puzzle.level || currentLevel;
    setActiveLevelControl(lvl);
    const code = formatPuzzleCode(state.puzzle.size, lvl, state.puzzle.seed, Boolean(state.puzzle.scenic));
    seedDisplayEl.textContent = code;
    if (bookmarkBtnEl) {
      const saved = isCodeSaved(code);
      bookmarkBtnEl.textContent = saved ? "★" : "☆";
      bookmarkBtnEl.classList.toggle("saved", saved);
      bookmarkBtnEl.title = saved ? "Remove from Saved Favorites" : "Save puzzle to Favorites";
    }
  }

  function buildSideTrainSvg() {
    return `
      <svg viewBox="0 0 420 92" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <!-- Soft distant meadow hills -->
        <ellipse cx="78" cy="74" rx="110" ry="26" fill="#a8d174" opacity="0.7"/>
        <ellipse cx="330" cy="76" rx="130" ry="28" fill="#9bc766" opacity="0.7"/>
        <!-- Little track bed & sleepers -->
        <rect x="0" y="74" width="420" height="7" fill="#d8cab2"/>
        <g stroke="#8c5a3c" stroke-width="4" stroke-linecap="round">
          <line x1="18" y1="77" x2="26" y2="77"/><line x1="42" y1="77" x2="50" y2="77"/>
          <line x1="66" y1="77" x2="74" y2="77"/><line x1="90" y1="77" x2="98" y2="77"/>
          <line x1="114" y1="77" x2="122" y2="77"/><line x1="138" y1="77" x2="146" y2="77"/>
          <line x1="162" y1="77" x2="170" y2="77"/><line x1="186" y1="77" x2="194" y2="77"/>
          <line x1="210" y1="77" x2="218" y2="77"/><line x1="234" y1="77" x2="242" y2="77"/>
          <line x1="258" y1="77" x2="266" y2="77"/><line x1="282" y1="77" x2="290" y2="77"/>
          <line x1="306" y1="77" x2="314" y2="77"/><line x1="330" y1="77" x2="338" y2="77"/>
          <line x1="354" y1="77" x2="362" y2="77"/><line x1="378" y1="77" x2="386" y2="77"/>
          <line x1="402" y1="77" x2="410" y2="77"/>
        </g>
        <line x1="0" y1="75" x2="420" y2="75" stroke="#475569" stroke-width="2.4"/>

        <!-- Little station signpost on the right -->
        <g transform="translate(345, 36)">
          <rect x="6" y="14" width="3.5" height="26" fill="#7c4f2b"/>
          <rect x="-8" y="6" width="32" height="12" rx="3" fill="#fffdf6" stroke="#c45d19" stroke-width="1.6"/>
          <text x="8" y="15" text-anchor="middle" font-family="Georgia, serif" font-size="8.5" font-weight="700" fill="#b45309">EXIT</text>
        </g>

        <!-- Continuous animated steam puffs rising from chimney (x=271, y=26) -->
        <g>
          <circle class="side-puff p1" cx="271" cy="24" r="6.5" fill="#ffffff" stroke="#c3d5e2" stroke-width="1"/>
          <circle class="side-puff p2" cx="271" cy="24" r="8" fill="#ffffff" stroke="#c3d5e2" stroke-width="1"/>
          <circle class="side-puff p3" cx="271" cy="24" r="7" fill="#ffffff" stroke="#c3d5e2" stroke-width="1"/>
          <circle class="side-puff p4" cx="271" cy="24" r="8.5" fill="#ffffff" stroke="#c3d5e2" stroke-width="1"/>
        </g>

        <!-- Sideways-on Passenger Coach -->
        <g class="side-train-body">
          <!-- Coupler bar -->
          <rect x="176" y="61" width="16" height="3.5" rx="1.5" fill="#475569"/>
          <!-- Coach chassis -->
          <rect x="86" y="60" width="94" height="6" rx="2" fill="#5b3114"/>
          <!-- Coach body -->
          <rect x="90" y="37" width="86" height="24" rx="4" fill="#c0392b" stroke="#7f1d1d" stroke-width="1.6"/>
          <rect x="90" y="40" width="86" height="13" fill="#f7ead0"/>
          <!-- Coach windows -->
          <rect x="97" y="42" width="14" height="9" rx="2" fill="#bae6fd" stroke="#b9833a" stroke-width="1.2"/>
          <rect x="117" y="42" width="14" height="9" rx="2" fill="#bae6fd" stroke="#b9833a" stroke-width="1.2"/>
          <rect x="137" y="42" width="14" height="9" rx="2" fill="#bae6fd" stroke="#b9833a" stroke-width="1.2"/>
          <rect x="157" y="42" width="14" height="9" rx="2" fill="#bae6fd" stroke="#b9833a" stroke-width="1.2"/>
          <!-- Coach curved roof -->
          <path d="M86 38 Q133 30 180 38 Z" fill="#8c5a3c" stroke="#5b3114" stroke-width="1.4"/>
          <rect x="108" y="31" width="50" height="4" rx="2" fill="#d49b3d"/>
          <!-- Coach wheels -->
          <circle cx="108" cy="68" r="6.5" fill="#334155" stroke="#d49b3d" stroke-width="2"/>
          <circle cx="108" cy="68" r="2" fill="#f5d896"/>
          <circle cx="158" cy="68" r="6.5" fill="#334155" stroke="#d49b3d" stroke-width="2"/>
          <circle cx="158" cy="68" r="2" fill="#f5d896"/>
        </g>

        <!-- Sideways-on Steam Locomotive (Bella's Loco!) -->
        <g class="side-train-body">
          <!-- Undercarriage -->
          <rect x="188" y="60" width="102" height="6.5" rx="2" fill="#2c3540"/>
          <!-- Crimson cab -->
          <rect x="191" y="32" width="34" height="29" rx="3" fill="#c0392b" stroke="#7f1d1d" stroke-width="1.6"/>
          <!-- Cab roof overhang -->
          <path d="M186 33 Q208 26 230 33 L228 36 L188 36 Z" fill="#8e281d" stroke="#5c1710" stroke-width="1.3"/>
          <!-- Cab window with golden trim -->
          <rect x="198" y="38" width="18" height="12" rx="2.5" fill="#fef3c7" stroke="#d49b3d" stroke-width="1.5"/>
          <!-- Emerald boiler -->
          <rect x="224" y="40" width="52" height="21" rx="4" fill="#1e6f54" stroke="#114635" stroke-width="1.6"/>
          <rect x="226" y="43" width="46" height="3.5" rx="1.7" fill="rgba(255,255,255,0.28)"/>
          <!-- Brass boiler bands -->
          <rect x="236" y="40" width="3" height="21" fill="#e0a943"/>
          <rect x="255" y="40" width="3" height="21" fill="#e0a943"/>
          <!-- Brass steam dome -->
          <path d="M241 40 C241 31 252 31 252 40 Z" fill="#e6b24c" stroke="#8a5a14" stroke-width="1.3"/>
          <!-- Front black smokebox -->
          <rect x="264" y="39" width="21" height="22" rx="3.5" fill="#2c3540" stroke="#181f26" stroke-width="1.5"/>
          <!-- Chimney / smokestack -->
          <rect x="267" y="25" width="8.5" height="15" rx="1.5" fill="#1f2937" stroke="#111827" stroke-width="1.2"/>
          <rect x="265" y="24" width="12.5" height="3.5" rx="1.5" fill="#e0a943" stroke="#8a5a14" stroke-width="1"/>
          <!-- Golden cowcatcher & headlamp -->
          <path d="M285 66 L300 66 L286 55 Z" fill="#d99b38" stroke="#8a5a14" stroke-width="1.3" stroke-linejoin="round"/>
          <circle cx="287" cy="46" r="3.4" fill="#fef08a" stroke="#b45309" stroke-width="1.2"/>
          <!-- Spoked driving wheels + connecting rod -->
          <circle cx="205" cy="67.5" r="8" fill="#334155" stroke="#e0a943" stroke-width="2.2"/>
          <circle cx="205" cy="67.5" r="2.4" fill="#fef3c7"/>
          <circle cx="232" cy="67.5" r="8" fill="#334155" stroke="#e0a943" stroke-width="2.2"/>
          <circle cx="232" cy="67.5" r="2.4" fill="#fef3c7"/>
          <circle cx="258" cy="68.5" r="7" fill="#334155" stroke="#e0a943" stroke-width="2"/>
          <circle cx="258" cy="68.5" r="2" fill="#fef3c7"/>
          <circle cx="277" cy="69.5" r="5.8" fill="#334155" stroke="#e0a943" stroke-width="1.8"/>
          <line x1="205" y1="67.5" x2="258" y2="68.5" stroke="#e0a943" stroke-width="2.2" stroke-linecap="round"/>
        </g>
      </svg>
    `;
  }

  function renderBanner() {
    if (state.status === "won") {
      bannerEl.className = "banner won";
      bannerEl.innerHTML = `
        <div class="victory-stage" aria-label="Bella's Loco puffing happily at the station">
          ${buildSideTrainSvg()}
          <button type="button" class="replay-chip" data-banner="replay" title="Replay victory train run">Replay</button>
        </div>
      `;
    } else if (state.status === "lost") {
      bannerEl.className = "banner lost";
      if (state.mapTileIndex !== null) {
        bannerEl.innerHTML = `
          <span>Out of steam! Add a Scenery Hint to keep going (and upcoming tiles are now gentler).</span>
          <div class="banner-actions">
            <button class="action-btn btn-hint" data-banner="hint">Hint (+Scenery)</button>
            <button class="action-btn" data-banner="restart">Try Again</button>
            <button class="action-btn" data-banner="map">← Map</button>
          </div>
        `;
      } else {
        bannerEl.innerHTML = `
          <span>Out of steam! No lives left.</span>
          <div class="banner-actions">
            <button class="action-btn" data-banner="restart">Try Again</button>
            <button class="action-btn" data-banner="reveal">Reveal Solution</button>
            <button class="action-btn btn-primary" data-banner="new">New Puzzle</button>
          </div>
        `;
      }
    } else {
      bannerEl.className = "banner hidden";
      bannerEl.innerHTML = "";
    }
  }

  function renderBoard() {
    const { puzzle, occupied, empty, selected, startKey, endKey, clueCells } = state;
    const n = puzzle.size;
    boardEl.classList.toggle("size-8", n === 8);
    boardEl.classList.toggle("size-10", n === 10);

    // Grid layout:
    // Cols: [row-count] [W-apron] [0..n-1] [E-apron]
    // Rows: [col-count] [N-apron] [0..n-1] [S-apron]
    boardEl.style.gridTemplateColumns = `var(--header-size) var(--apron-size) repeat(${n}, var(--cell-size)) var(--apron-size)`;
    boardEl.style.gridTemplateRows = `var(--header-size) var(--apron-size) repeat(${n}, var(--cell-size)) var(--apron-size)`;
    boardEl.innerHTML = "";

    const rowOccupied = Array(n).fill(0);
    const colOccupied = Array(n).fill(0);
    for (const k of occupied) {
      const [r, c] = k.split(",").map(Number);
      rowOccupied[r]++;
      colOccupied[c]++;
    }

    function addEmptySpacer() {
      boardEl.appendChild(document.createElement("div"));
    }

    function makeApron(edgeSide, r, c) {
      const div = document.createElement("div");
      div.className = "apron";
      const isStart = puzzle.start[0] === r && puzzle.start[1] === c && puzzle.start_edge === edgeSide;
      const isEnd = puzzle.end[0] === r && puzzle.end[1] === c && puzzle.end_edge === edgeSide;
      if (isStart || isEnd) {
        div.innerHTML =
          buildApronStubSvg(edgeSide) +
          `<span class="station-tag ${isStart ? "start" : "end"}" title="${isStart ? "Start" : "End"}">${isStart ? "S" : "E"}</span>`;
      }
      return div;
    }

    // Row 0: Column count headers
    addEmptySpacer();
    addEmptySpacer();
    for (let c = 0; c < n; c++) {
      const hdr = document.createElement("div");
      const colClass =
        colOccupied[c] === puzzle.col_counts[c]
          ? " done"
          : colOccupied[c] > puzzle.col_counts[c]
            ? " over"
            : "";
      hdr.className = "count-header" + colClass;
      hdr.textContent = String(puzzle.col_counts[c]);
      hdr.title = `Column ${c + 1}: ${colOccupied[c]} / ${puzzle.col_counts[c]} occupied`;
      boardEl.appendChild(hdr);
    }
    addEmptySpacer();

    // Row 1: North apron
    addEmptySpacer();
    addEmptySpacer();
    for (let c = 0; c < n; c++) {
      boardEl.appendChild(makeApron("N", 0, c));
    }
    addEmptySpacer();

    // Rows 2..n+1: [row-count] [W-apron] [cells...] [E-apron]
    for (let r = 0; r < n; r++) {
      const rhdr = document.createElement("div");
      const rowClass =
        rowOccupied[r] === puzzle.row_counts[r]
          ? " done"
          : rowOccupied[r] > puzzle.row_counts[r]
            ? " over"
            : "";
      rhdr.className = "count-header" + rowClass;
      rhdr.textContent = String(puzzle.row_counts[r]);
      rhdr.title = `Row ${r + 1}: ${rowOccupied[r]} / ${puzzle.row_counts[r]} occupied`;
      boardEl.appendChild(rhdr);

      boardEl.appendChild(makeApron("W", r, 0));

      for (let c = 0; c < n; c++) {
        const key = cellKey(r, c);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cell";
        btn.dataset.r = String(r);
        btn.dataset.c = String(c);
        btn.setAttribute("aria-label", `Row ${r + 1} Column ${c + 1}`);

        if ((r + c) % 2 === 1) btn.classList.add("alt-grass");
        if (r === 0) btn.classList.add("top-edge");
        if (r === n - 1) btn.classList.add("bottom-edge");
        if (c === 0) btn.classList.add("left-edge");
        if (c === n - 1) btn.classList.add("right-edge");
        if (occupied.has(key)) btn.classList.add("is-occupied");
        if (empty.has(key)) btn.classList.add("is-empty");
        if (state.obstacles.has(key)) {
          btn.classList.add(isWaterKind(getObstacleKind(key)) ? "is-water" : "is-scenery");
        }
        if (selected && selected[0] === r && selected[1] === c) {
          btn.classList.add("selected");
        }

        btn.innerHTML = buildCellSvg(r, c);

        if (key === startKey) {
          btn.insertAdjacentHTML("beforeend", `<span class="cell-badge start">S</span>`);
        } else if (key === endKey) {
          btn.insertAdjacentHTML("beforeend", `<span class="cell-badge end">E</span>`);
        } else if (clueCells.has(key)) {
          btn.insertAdjacentHTML("beforeend", `<span class="cell-badge clue">★</span>`);
        }

        boardEl.appendChild(btn);
      }

      boardEl.appendChild(makeApron("E", r, n - 1));
    }

    // Final row: South apron
    addEmptySpacer();
    addEmptySpacer();
    for (let c = 0; c < n; c++) {
      boardEl.appendChild(makeApron("S", n - 1, c));
    }
    addEmptySpacer();

    // Attach persistent locomotive SVG overlay flush over the N x N grid cells
    boardEl.style.setProperty("--grid-n", String(n));
    locoOverlayEl.setAttribute("viewBox", `0 0 ${n * 100} ${n * 100}`);
    boardEl.appendChild(locoOverlayEl);
    fitBoardToViewport();
  }

  function fitBoardToViewport() {
    if (!state || !boardEl) return;
    const n = state.puzzle.size;
    const vw = Math.min(window.innerWidth || 0, document.documentElement.clientWidth || window.innerWidth || 0);
    const vh = window.innerHeight || 0;
    if (!vw) return;

    // On desktop/wide screens (> 820px), clear inline overrides so CSS clamps govern naturally
    if (vw > 820) {
      boardEl.style.removeProperty("--cell-size");
      boardEl.style.removeProperty("--header-size");
      boardEl.style.removeProperty("--apron-size");
      return;
    }

    const compact = vw <= 600;
    const headerSize = compact ? (n >= 10 ? 17 : n >= 8 ? 20 : 23) : n >= 10 ? 24 : n >= 8 ? 28 : 34;
    const apronSize = compact ? (n >= 10 ? 11 : n >= 8 ? 14 : 17) : n >= 10 ? 20 : n >= 8 ? 24 : 28;
    const maxCell = compact ? (n >= 10 ? 32 : n >= 8 ? 40 : 50) : n >= 10 ? 48 : n >= 8 ? 58 : 74;

    const appEl = document.querySelector(".app");
    const frameEl = boardEl.closest(".board-frame");
    const topbarEl = document.querySelector(".topbar");
    const quickBarEl = document.querySelector(".quick-bar");

    const appStyle = appEl ? getComputedStyle(appEl) : null;
    const frameStyle = frameEl ? getComputedStyle(frameEl) : null;
    const appPadX = appStyle ? parseFloat(appStyle.paddingLeft) + parseFloat(appStyle.paddingRight) : 12;
    const frameExtraX = frameStyle
      ? parseFloat(frameStyle.paddingLeft) +
        parseFloat(frameStyle.paddingRight) +
        parseFloat(frameStyle.borderLeftWidth) +
        parseFloat(frameStyle.borderRightWidth)
      : 14;
    const frameExtraY = frameStyle
      ? parseFloat(frameStyle.paddingTop) +
        parseFloat(frameStyle.paddingBottom) +
        parseFloat(frameStyle.borderTopWidth) +
        parseFloat(frameStyle.borderBottomWidth)
      : 16;

    const availW = Math.max(180, vw - appPadX - frameExtraX - 4);
    const maxCellW = Math.floor((availW - headerSize - 2 * apronSize) / n);

    let cellSize = Math.min(maxCell, maxCellW);

    // On phones, also ensure the board + Tap Mode bar fit vertically without clipping
    if (compact && vh > 360) {
      const topH = topbarEl ? topbarEl.getBoundingClientRect().height : 120;
      const mapBarH =
        mapPlayBarEl && !mapPlayBarEl.classList.contains("hidden")
          ? mapPlayBarEl.getBoundingClientRect().height + 8
          : 0;
      const quickH = quickBarEl ? quickBarEl.getBoundingClientRect().height : 40;
      const availH = vh - topH - mapBarH - quickH - frameExtraY - 34;
      if (availH > 180) {
        const maxCellH = Math.floor((availH - headerSize - 2 * apronSize) / n);
        cellSize = Math.min(cellSize, maxCellH);
      }
    }

    cellSize = Math.max(18, cellSize);
    boardEl.style.setProperty("--header-size", `${headerSize}px`);
    boardEl.style.setProperty("--apron-size", `${apronSize}px`);
    boardEl.style.setProperty("--cell-size", `${cellSize}px`);
  }

  function renderAll() {
    renderHud();
    renderBoard();
    renderBanner();
  }

  // ---- Puzzle loading ----

  function setActiveSizeButton(sz) {
    currentSize = sz;
    sizeButtons.forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.size) === sz);
    });
  }

  function setActiveLevelControl(lvl) {
    currentLevel = lvl;
    if (levelSelectEl) {
      levelSelectEl.value = String(lvl);
      const band = lvl <= 3 ? "band-low" : lvl <= 6 ? "band-mid" : "band-high";
      levelSelectEl.className = `level-select ${band}`;
    }
  }

  function setScenicMode(enabled, { reload = false } = {}) {
    scenicMode = Boolean(enabled);
    try {
      localStorage.setItem(SCENIC_MODE_KEY, scenicMode ? "1" : "0");
    } catch (_) {}
    if (scenicBtnEl) {
      scenicBtnEl.classList.toggle("active", scenicMode);
      scenicBtnEl.setAttribute("aria-pressed", String(scenicMode));
    }
    applyDeviceLabels();
    if (reload) {
      loadPuzzle(null, currentLevel, currentSize, { scenic: scenicMode });
    }
  }

  function useLocalEngine() {
    return typeof window.TraxEngine !== "undefined";
  }

  // ---- Mystery Country Railway Maps ----
  const MAP_STORAGE_KEY = "bellasLoco.mysteryMaps.v1";
  let mysteryMapStore = null; // { deckOrder: string[], currentCountryId: string, maps: { [id]: railwayMap } }
  let railwayMap = null;
  let viewingArchivedCountryId = null;
  let completedGalleryOpen = false;
  let mapViewOpen = false;
  let mapSetupSize = 6;
  let mapSetupMaxLevel = 7;
  let mapLocoRafId = null;

  function shuffleArray(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function isCountryMapCompleted(map) {
    return Boolean(map && Array.isArray(map.tiles) && map.tiles.length > 0 && map.tiles.every((t) => t.solved && t.solution));
  }

  function getCompletedCountryIds() {
    if (!mysteryMapStore) mysteryMapStore = loadMysteryMapStore();
    return mysteryMapStore.deckOrder.filter((id) => isCountryMapCompleted(mysteryMapStore.maps[id]));
  }

  function getNextUncompletedCountryId(excludeId = null) {
    if (!mysteryMapStore) mysteryMapStore = loadMysteryMapStore();
    for (const id of mysteryMapStore.deckOrder) {
      if (id === excludeId) continue;
      if (!isCountryMapCompleted(mysteryMapStore.maps[id])) return id;
    }
    return null;
  }

  const VALID_EDGES = new Set(["N", "S", "E", "W"]);

  function getCountryCatalog() {
    return window.TraxMaps && Array.isArray(window.TraxMaps.MYSTERY_COUNTRIES)
      ? window.TraxMaps.MYSTERY_COUNTRIES
      : [];
  }

  function getCountryMeta(countryId) {
    const catalog = getCountryCatalog();
    return catalog.find((c) => c.id === countryId) || catalog[0] || null;
  }

  function sanitizeCoordPair(raw, size) {
    if (!Array.isArray(raw) || raw.length !== 2) return null;
    const r = Number(raw[0]);
    const c = Number(raw[1]);
    if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= size || c < 0 || c >= size) {
      return null;
    }
    return [r, c];
  }

  function sanitizeRailwayMap(raw, countryMeta) {
    if (!raw || typeof raw !== "object" || !countryMeta) return null;
    const tileSize = Number(raw.tileSize);
    const cols = Number(raw.cols);
    const rows = Number(raw.rows);
    const expectedTotal = countryMeta.cols * countryMeta.rows;
    const maxLevel = Number(raw.maxLevel);
    const currentLevel = Number(raw.currentLevel);
    const seed = Number(raw.seed);
    const unlockedIndex = Number(raw.unlockedIndex);

    if ((tileSize !== 6 && tileSize !== 8) || cols !== countryMeta.cols || rows !== countryMeta.rows) {
      return null;
    }
    if (!Number.isInteger(maxLevel) || maxLevel < 1 || maxLevel > 10) return null;
    if (!Number.isInteger(currentLevel) || currentLevel < 1 || currentLevel > 10) return null;
    if (!Number.isInteger(seed) || seed < 0) return null;
    if (!Number.isInteger(unlockedIndex) || unlockedIndex < 0 || unlockedIndex > expectedTotal) return null;
    if (!Array.isArray(raw.tiles) || raw.tiles.length !== expectedTotal) return null;

    const seenPos = new Set();
    const cleanTiles = [];
    for (let i = 0; i < expectedTotal; i++) {
      const t = raw.tiles[i];
      if (!t || typeof t !== "object") return null;
      const mr = Number(t.mr);
      const mc = Number(t.mc);
      const tSeed = Number(t.seed);
      const entryPos = Number(t.entryPos);
      const exitPos = Number(t.exitPos);
      if (!Number.isInteger(mr) || mr < 0 || mr >= rows || !Number.isInteger(mc) || mc < 0 || mc >= cols) {
        return null;
      }
      const posKey = `${mr},${mc}`;
      if (seenPos.has(posKey)) return null;
      seenPos.add(posKey);
      if (!Number.isInteger(tSeed) || tSeed < 0) return null;
      if (!VALID_EDGES.has(t.entryEdge) || !VALID_EDGES.has(t.exitEdge)) return null;
      if (!Number.isInteger(entryPos) || entryPos < 0 || entryPos >= tileSize) return null;
      if (!Number.isInteger(exitPos) || exitPos < 0 || exitPos >= tileSize) return null;
      const entryCoord = sanitizeCoordPair(t.entryCoord, tileSize);
      const exitCoord = sanitizeCoordPair(t.exitCoord, tileSize);
      if (!entryCoord || !exitCoord) return null;

      const solved = Boolean(t.solved);
      let solution = null;
      if (solved) {
        if (!Array.isArray(t.solution) || t.solution.length < 2 || t.solution.length > tileSize * tileSize) {
          return null;
        }
        solution = [];
        for (let k = 0; k < t.solution.length; k++) {
          const pt = sanitizeCoordPair(t.solution[k], tileSize);
          if (!pt) return null;
          if (k > 0) {
            const prev = solution[k - 1];
            if (Math.abs(pt[0] - prev[0]) + Math.abs(pt[1] - prev[1]) !== 1) return null;
          }
          solution.push(pt);
        }
      }

      const solvedLevelNum = t.solvedLevel === null || t.solvedLevel === undefined ? null : Number(t.solvedLevel);
      const solvedLevel =
        solvedLevelNum !== null && Number.isInteger(solvedLevelNum) && solvedLevelNum >= 1 && solvedLevelNum <= 10
          ? solvedLevelNum
          : null;

      const regionalName =
        countryMeta.tileNames && countryMeta.tileNames[mr] && countryMeta.tileNames[mr][mc]
          ? countryMeta.tileNames[mr][mc]
          : `Station ${i + 1}`;

      cleanTiles.push({
        index: i,
        mr,
        mc,
        name: regionalName,
        seed: tSeed,
        entryEdge: t.entryEdge,
        entryPos,
        entryCoord,
        exitEdge: t.exitEdge,
        exitPos,
        exitCoord,
        solved,
        cleanSolve: Boolean(t.cleanSolve),
        solvedLevel,
        solution,
      });
    }

    const guessedAtRaw = raw.guessedAtTiles === null || raw.guessedAtTiles === undefined ? null : Number(raw.guessedAtTiles);
    const guessedAtTiles =
      guessedAtRaw !== null && Number.isInteger(guessedAtRaw) && guessedAtRaw >= 0 && guessedAtRaw <= expectedTotal
        ? guessedAtRaw
        : null;
    const guessAttemptsNum = Number(raw.guessAttempts);
    const guessAttempts = Number.isInteger(guessAttemptsNum) && guessAttemptsNum >= 0 ? guessAttemptsNum : 0;

    return {
      code: `M${tileSize}-${maxLevel}-${seed}`,
      countryId: countryMeta.id,
      seed,
      cols,
      rows,
      tileSize,
      maxLevel,
      startLevel: Math.max(1, maxLevel - 3),
      currentLevel,
      unlockedIndex,
      guessed: Boolean(raw.guessed),
      guessedAtTiles,
      guessAttempts,
      tiles: cleanTiles,
    };
  }

  function loadMysteryMapStore() {
    const catalog = getCountryCatalog();
    const validIds = new Set(catalog.map((c) => c.id));
    let deckOrder = [];
    const maps = {};
    let savedCurrent = null;
    let hadDeck = false;

    try {
      const raw = localStorage.getItem(MAP_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          if (Array.isArray(parsed.deckOrder)) {
            const seen = new Set();
            for (const id of parsed.deckOrder) {
              if (typeof id === "string" && validIds.has(id) && !seen.has(id)) {
                seen.add(id);
                deckOrder.push(id);
              }
            }
            hadDeck = deckOrder.length > 0;
          }
          if (parsed.maps && typeof parsed.maps === "object") {
            for (const c of catalog) {
              if (parsed.maps[c.id]) {
                const clean = sanitizeRailwayMap(parsed.maps[c.id], c);
                if (clean) maps[c.id] = clean;
              }
            }
          }
          const candidate =
            typeof parsed.currentCountryId === "string"
              ? parsed.currentCountryId
              : typeof parsed.activeCountryId === "string"
                ? parsed.activeCountryId
                : null;
          if (candidate && validIds.has(candidate)) {
            savedCurrent = candidate;
          }
        }
      }
    } catch (_) {}

    // Append any newly added countries (or build the initial per-player deck) in a random shuffled order
    const inDeck = new Set(deckOrder);
    const missing = catalog.map((c) => c.id).filter((id) => !inDeck.has(id));
    if (missing.length > 0) {
      // Keep any already-started legacy maps ahead of brand-new shuffled countries
      const startedMissing = missing.filter((id) => Boolean(maps[id]));
      const unstartedMissing = shuffleArray(missing.filter((id) => !maps[id]));
      deckOrder = deckOrder.concat(startedMissing, unstartedMissing);
    }

    let currentCountryId = savedCurrent;
    if (!currentCountryId || !validIds.has(currentCountryId)) {
      currentCountryId = deckOrder.find((id) => !isCountryMapCompleted(maps[id])) || deckOrder[0] || "taiwan";
    }

    const store = { deckOrder, currentCountryId, maps };
    if (!hadDeck) {
      try {
        localStorage.setItem(MAP_STORAGE_KEY, JSON.stringify(store));
      } catch (_) {}
    }
    return store;
  }

  function saveRailwayMap() {
    if (!mysteryMapStore) return;
    if (railwayMap && railwayMap.countryId) {
      mysteryMapStore.maps[railwayMap.countryId] = railwayMap;
      if (!viewingArchivedCountryId) {
        mysteryMapStore.currentCountryId = railwayMap.countryId;
      }
    }
    try {
      localStorage.setItem(MAP_STORAGE_KEY, JSON.stringify(mysteryMapStore));
    } catch (_) {}
  }

  function createNewRailwayMap({
    countryId = null,
    tileSize = mapSetupSize,
    maxLevel = mapSetupMaxLevel,
    seed = null,
  } = {}) {
    if (!useLocalEngine() || typeof window.TraxEngine.generateRailwayMap !== "function") return null;
    if (!mysteryMapStore) mysteryMapStore = loadMysteryMapStore();
    const country = getCountryMeta(countryId || mysteryMapStore.currentCountryId);
    if (!country) return null;

    const raw = window.TraxEngine.generateRailwayMap({
      seed: seed !== null ? seed : Math.floor(Math.random() * 9999) + 1,
      cols: country.cols,
      rows: country.rows,
      tileSize,
      maxLevel,
      countryId: country.id,
      tileNames: country.tileNames,
    });
    railwayMap = {
      ...raw,
      countryId: country.id,
      currentLevel: raw.startLevel,
      unlockedIndex: 0,
      guessed: false,
      guessedAtTiles: null,
      guessAttempts: 0,
      tiles: raw.tiles.map((t) => ({
        ...t,
        solved: false,
        cleanSolve: false,
        solvedLevel: null,
        solution: null,
      })),
    };
    mapSetupSize = railwayMap.tileSize;
    mapSetupMaxLevel = railwayMap.maxLevel;
    viewingArchivedCountryId = null;
    mysteryMapStore.currentCountryId = country.id;
    mysteryMapStore.maps[country.id] = railwayMap;
    saveRailwayMap();
    return railwayMap;
  }

  function ensureRailwayMap(countryId = null) {
    if (!mysteryMapStore) mysteryMapStore = loadMysteryMapStore();
    const targetId = countryId || viewingArchivedCountryId || mysteryMapStore.currentCountryId;
    const country = getCountryMeta(targetId);
    if (!country) return null;

    if (mysteryMapStore.maps[country.id]) {
      railwayMap = mysteryMapStore.maps[country.id];
      mapSetupSize = railwayMap.tileSize;
      mapSetupMaxLevel = railwayMap.maxLevel;
      return railwayMap;
    }
    return createNewRailwayMap({ countryId: country.id, tileSize: mapSetupSize, maxLevel: mapSetupMaxLevel });
  }

  function advanceToNextMysteryCountry() {
    if (!mysteryMapStore) mysteryMapStore = loadMysteryMapStore();
    const currentMap = mysteryMapStore.maps[mysteryMapStore.currentCountryId];
    // Strictly enforce: cannot start a new mystery country until the current one is 100% completed!
    if (!isCountryMapCompleted(currentMap)) return false;

    const nextId = getNextUncompletedCountryId();
    if (!nextId) return false;

    viewingArchivedCountryId = null;
    completedGalleryOpen = false;
    createNewRailwayMap({ countryId: nextId, tileSize: mapSetupSize, maxLevel: mapSetupMaxLevel });
    exitMapTileMode();
    if (mapGuessFeedbackEl) mapGuessFeedbackEl.textContent = "";
    if (mapGuessInputEl) mapGuessInputEl.value = "";
    renderRailwayMapView({ autoRunFinale: false });
    return true;
  }

  function cancelMapLocoAnim() {
    if (mapLocoRafId !== null) {
      cancelAnimationFrame(mapLocoRafId);
      mapLocoRafId = null;
    }
  }

  function exitMapTileMode() {
    if (state) {
      state.mapTileIndex = null;
      state.mapHintUnlocked = false;
    }
    if (mapPlayBarEl) mapPlayBarEl.classList.add("hidden");
  }

  function updateMapPlayBar() {
    if (!mapPlayBarEl) return;
    if (!state || state.mapTileIndex === null || !railwayMap) {
      mapPlayBarEl.classList.add("hidden");
      return;
    }
    const tile = railwayMap.tiles[state.mapTileIndex];
    if (!tile) {
      mapPlayBarEl.classList.add("hidden");
      return;
    }
    mapPlayBarEl.classList.remove("hidden");
    const lvl = state.puzzle.level;
    const totalTiles = railwayMap.tiles.length;
    const hintTag = state.mapHintsUsed > 0 ? ` · ${state.mapHintsUsed} hint${state.mapHintsUsed > 1 ? "s" : ""}` : "";
    if (mapTileInfoEl) {
      mapTileInfoEl.textContent = `${tile.name} · ${tile.index + 1}/${totalTiles} · ${lvl}/10${hintTag}`;
    }
    if (mapHintBtnEl) {
      const showHint = state.mapHintUnlocked && state.status !== "won" && state.status !== "revealed";
      mapHintBtnEl.classList.toggle("hidden", !showHint);
    }
    if (mapNextBtnEl) {
      const showNext = state.status === "won";
      mapNextBtnEl.classList.toggle("hidden", !showNext);
      if (showNext) {
        const allDone = railwayMap.unlockedIndex >= totalTiles;
        mapNextBtnEl.textContent = allDone ? "View Grand Finale!" : "Next Tile →";
      }
    }
  }

  function onMapTileOutOfLives() {
    if (!state || state.mapTileIndex === null || !railwayMap) return;
    state.mapHintUnlocked = true;
    const tileIdx = state.mapTileIndex;
    let easedNote = "";
    if (!state.mapLostOnce && tileIdx === railwayMap.unlockedIndex) {
      state.mapLostOnce = true;
      const nextLvl = Math.max(1, railwayMap.currentLevel - 2);
      if (nextLvl < railwayMap.currentLevel) {
        railwayMap.currentLevel = nextLvl;
        saveRailwayMap();
        easedNote = ` Upcoming tiles eased to ${nextLvl}/10.`;
      }
    }
    updateMapPlayBar();
    setFeedback(
      `Out of steam! Tap Hint (+Scenery) to place an obstacle and restore 3 hearts.${easedNote}`,
      "error"
    );
  }

  function applyMapSceneryHint() {
    if (!state || state.mapTileIndex === null || !state.mapHintUnlocked) return;
    if (state.status === "won" || state.status === "revealed") return;

    const n = state.puzzle.size;
    const freshCands = [];
    const fallbackCands = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const k = cellKey(r, c);
        if (state.solutionCells.has(k) || state.obstacles.has(k)) continue;
        if (!state.empty.has(k)) freshCands.push([r, c]);
        else fallbackCands.push([r, c]);
      }
    }

    const pool = freshCands.length > 0 ? freshCands : fallbackCands;
    state.lives = MAX_LIVES;
    state.status = "playing";

    if (pool.length === 0) {
      renderAll();
      updateMapPlayBar();
      setFeedback("All non-track squares are already marked — 3 hearts restored!", "ok");
      return;
    }

    const [hr, hc] = pool[Math.floor(Math.random() * pool.length)];
    const hk = cellKey(hr, hc);
    const landKinds = ["cottage", "mountain", "trees"];
    const kind = landKinds[Math.floor(Math.random() * landKinds.length)];

    state.empty.delete(hk);
    state.obstacles.add(hk);
    state.obstacleKinds[hk] = kind;
    state.puzzle.obstacles.push([hr, hc]);
    if (!state.puzzle.obstacle_kinds) state.puzzle.obstacle_kinds = {};
    state.puzzle.obstacle_kinds[hk] = kind;
    state.mapHintsUsed++;
    state.selected = [hr, hc];

    SFX.markY();
    renderAll();
    updateMapPlayBar();
    resumeTimer();
    const label = kind === "cottage" ? "a cottage" : kind === "mountain" ? "a mountain" : "pine woods";
    setFeedback(`Hint placed ${label} at Row ${hr + 1}, Col ${hc + 1} — 3 hearts restored!`, "ok");
  }

  function onMapTileSolved(timeSuffix) {
    if (!state || state.mapTileIndex === null || !railwayMap) return;
    const idx = state.mapTileIndex;
    const tile = railwayMap.tiles[idx];
    if (!tile) return;

    const wasFrontier = idx === railwayMap.unlockedIndex;
    const isClean = !isFreePlay() && state.lives === MAX_LIVES && !state.mapLostOnce && state.mapHintsUsed === 0;

    tile.solved = true;
    tile.cleanSolve = Boolean(tile.cleanSolve || isClean);
    tile.solvedLevel = state.puzzle.level;
    tile.solution = state.puzzle.solution.map(([r, c]) => [r, c]);
    tile.obstacles = (state.puzzle.obstacles || []).map(([r, c]) => [r, c]);
    tile.obstacleKinds = { ...(state.obstacleKinds || {}) };
    tile.waterKind = state.waterKind || null;

    let diffNote = "";
    if (wasFrontier) {
      railwayMap.unlockedIndex = Math.min(railwayMap.tiles.length, idx + 1);
      if (isClean) {
        railwayMap.currentLevel = railwayMap.maxLevel;
        diffNote = ` Clean 3-heart solve — jumping to ${railwayMap.maxLevel}/10!`;
      } else if (isFreePlay()) {
        railwayMap.currentLevel = Math.min(railwayMap.maxLevel, railwayMap.currentLevel + 1);
      }
      // If 1–2 lives were lost (without running out), hold currentLevel steady.
      // If lives ran out earlier, currentLevel was already lowered by -2.
    }
    saveRailwayMap();
    updateMapPlayBar();

    const allDone = railwayMap.tiles.every((t) => t.solved && t.solution);
    const totalTiles = railwayMap.tiles.length;
    if (allDone) {
      const country = getCountryMeta(railwayMap.countryId);
      const revealName = country ? ` (${country.answer})` : "";
      setFeedback(`All ${totalTiles} tiles connected${revealName}${timeSuffix}! Returning to the map for the grand train journey…`, "ok");
    } else {
      setFeedback(`${tile.name} (${idx + 1}/${totalTiles}) revealed${timeSuffix}!${diffNote} Returning to map…`, "ok");
    }
  }

  function buildTileTrackPathD(solution, startEdge, endEdge, offsetX = 0, offsetY = 0) {
    if (!solution || solution.length < 2) return "";
    const edgePt = (r, c, dir) => {
      const x0 = offsetX + c * 100;
      const y0 = offsetY + r * 100;
      if (dir === "N") return [x0 + 50, y0];
      if (dir === "S") return [x0 + 50, y0 + 100];
      if (dir === "W") return [x0, y0 + 50];
      return [x0 + 100, y0 + 50];
    };

    const [sr, sc] = solution[0];
    const [sx, sy] = edgePt(sr, sc, startEdge);
    const parts = [`M ${sx} ${sy}`];

    for (let i = 0; i < solution.length; i++) {
      const [r, c] = solution[i];
      const inDir = i === 0 ? startEdge : dirBetween(solution[i], solution[i - 1]);
      const outDir = i < solution.length - 1 ? dirBetween(solution[i], solution[i + 1]) : endEdge;
      const [ox, oy] = edgePt(r, c, outDir);
      const turnKey = `${inDir}>${outDir}`;
      if (turnKey in TURN_SWEEP) {
        parts.push(`A 50 50 0 0 ${TURN_SWEEP[turnKey]} ${ox} ${oy}`);
      } else {
        parts.push(`L ${ox} ${oy}`);
      }
    }
    return parts.join(" ");
  }

  function renderMiniTileSvg(tile, status, tileSize) {
    const dim = tileSize * 100;

    if (status === "locked") {
      // Unexplored tiles display their exact continuous slice of the painted 5x4 countryside atlas!
      return "";
    }

    if (status === "unlocked") {
      // Draw a crisp vintage incoming rail stub on the tile's entry border
      const [er, ec] = tile.entryCoord;
      const x0 = ec * 100;
      const y0 = er * 100;
      let stub = "";
      if (tile.entryEdge === "N") {
        stub = `<line x1="${x0 + 50}" y1="${y0}" x2="${x0 + 50}" y2="${y0 + 70}" stroke="rgba(255, 250, 236, 0.9)" stroke-width="40"/>
                <line x1="${x0 + 40}" y1="${y0}" x2="${x0 + 40}" y2="${y0 + 68}" stroke="#3e2f22" stroke-width="7"/>
                <line x1="${x0 + 60}" y1="${y0}" x2="${x0 + 60}" y2="${y0 + 68}" stroke="#3e2f22" stroke-width="7"/>`;
      } else if (tile.entryEdge === "S") {
        stub = `<line x1="${x0 + 50}" y1="${y0 + 100}" x2="${x0 + 50}" y2="${y0 + 30}" stroke="rgba(255, 250, 236, 0.9)" stroke-width="40"/>
                <line x1="${x0 + 40}" y1="${y0 + 100}" x2="${x0 + 40}" y2="${y0 + 32}" stroke="#3e2f22" stroke-width="7"/>
                <line x1="${x0 + 60}" y1="${y0 + 100}" x2="${x0 + 60}" y2="${y0 + 32}" stroke="#3e2f22" stroke-width="7"/>`;
      } else if (tile.entryEdge === "W") {
        stub = `<line x1="${x0}" y1="${y0 + 50}" x2="${x0 + 70}" y2="${y0 + 50}" stroke="rgba(255, 250, 236, 0.9)" stroke-width="40"/>
                <line x1="${x0}" y1="${y0 + 40}" x2="${x0 + 68}" y2="${y0 + 40}" stroke="#3e2f22" stroke-width="7"/>
                <line x1="${x0}" y1="${y0 + 60}" x2="${x0 + 68}" y2="${y0 + 60}" stroke="#3e2f22" stroke-width="7"/>`;
      } else {
        stub = `<line x1="${x0 + 100}" y1="${y0 + 50}" x2="${x0 + 30}" y2="${y0 + 50}" stroke="rgba(255, 250, 236, 0.9)" stroke-width="40"/>
                <line x1="${x0 + 100}" y1="${y0 + 40}" x2="${x0 + 32}" y2="${y0 + 40}" stroke="#3e2f22" stroke-width="7"/>
                <line x1="${x0 + 100}" y1="${y0 + 60}" x2="${x0 + 32}" y2="${y0 + 60}" stroke="#3e2f22" stroke-width="7"/>`;
      }
      return `<svg viewBox="0 0 ${dim} ${dim}" aria-hidden="true">${stub}</svg>`;
    }

    // Solved tile: mist lifts cleanly over the painted vintage countryside atlas,
    // leaving a classic cartographic railway line inked seamlessly across the landscape!
    const trackD = buildTileTrackPathD(tile.solution, tile.entryEdge, tile.exitEdge, 0, 0);
    const trackSvg = trackD
      ? `<path d="${trackD}" fill="none" stroke="rgba(255, 250, 236, 0.86)" stroke-width="42" stroke-linecap="butt" stroke-linejoin="round"/>
         <path d="${trackD}" fill="none" stroke="#6b4a2e" stroke-width="32" stroke-dasharray="9 19" stroke-linecap="butt"/>
         <path d="${trackD}" fill="none" stroke="#3a2c20" stroke-width="22" stroke-linecap="butt" stroke-linejoin="round"/>
         <path d="${trackD}" fill="none" stroke="#f5ebd4" stroke-width="9" stroke-linecap="butt" stroke-linejoin="round"/>`
      : "";

    let endCaps = "";
    const lastIdx = railwayMap ? railwayMap.tiles.length - 1 : 19;
    if (tile.index === 0 && tile.solution && tile.solution.length > 0) {
      const [sr, sc] = tile.solution[0];
      endCaps += `<circle cx="${sc * 100 + 50}" cy="${sr * 100 + 50}" r="34" fill="#1e7545" stroke="#fffaf0" stroke-width="8"/>
                  <circle cx="${sc * 100 + 50}" cy="${sr * 100 + 50}" r="38" fill="none" stroke="#4a3723" stroke-width="3"/>`;
    }
    if (tile.index === lastIdx && tile.solution && tile.solution.length > 0) {
      const [er, ec] = tile.solution[tile.solution.length - 1];
      endCaps += `<circle cx="${ec * 100 + 50}" cy="${er * 100 + 50}" r="34" fill="#be5520" stroke="#fffaf0" stroke-width="8"/>
                  <circle cx="${ec * 100 + 50}" cy="${er * 100 + 50}" r="38" fill="none" stroke="#4a3723" stroke-width="3"/>`;
    }

    return `<svg viewBox="0 0 ${dim} ${dim}" aria-hidden="true">${trackSvg}${endCaps}</svg>`;
  }

  function populateCountrySuggestions() {
    if (!countrySuggestionsEl || !window.TraxMaps) return;
    countrySuggestionsEl.textContent = "";
    for (const name of window.TraxMaps.GUESS_SUGGESTIONS) {
      const opt = document.createElement("option");
      opt.value = name;
      countrySuggestionsEl.appendChild(opt);
    }
  }

  function renderCompletedMapsGallery() {
    const catalog = getCountryCatalog();
    const completedIds = getCompletedCountryIds();
    const totalCountries = catalog.length;

    if (completedMapsBtnEl) {
      completedMapsBtnEl.textContent = `Completed: ${completedIds.length}/${totalCountries}`;
      completedMapsBtnEl.setAttribute("aria-expanded", String(completedGalleryOpen));
    }

    if (!completedMapsPanelEl || !completedMapsGridEl) return;
    completedMapsPanelEl.classList.toggle("hidden", !completedGalleryOpen);
    if (!completedGalleryOpen) return;

    if (completedMapsSummaryEl) {
      completedMapsSummaryEl.textContent =
        completedIds.length === 0
          ? "Complete every tile on your current mystery map to add it to your completed atlas."
          : `${completedIds.length} of ${totalCountries} mystery countries completed — tap any map to view it and replay Bella's Loco.`;
    }

    completedMapsGridEl.textContent = "";
    for (const id of completedIds) {
      const c = getCountryMeta(id);
      const saved = mysteryMapStore && mysteryMapStore.maps ? mysteryMapStore.maps[id] : null;
      if (!c || !saved) continue;

      const card = document.createElement("button");
      card.type = "button";
      const isViewing = Boolean(railwayMap && railwayMap.countryId === c.id);
      card.className = "completed-map-card" + (isViewing ? " viewing" : "");

      const thumb = document.createElement("div");
      thumb.className = "completed-map-thumb";
      const src = artAssetUrl(c.artKey, c.artFile);
      thumb.style.backgroundImage = `url("${src}")`;

      const nameEl = document.createElement("span");
      nameEl.className = "completed-map-name";
      nameEl.textContent = c.answer;

      const metaEl = document.createElement("span");
      metaEl.className = "completed-map-meta";
      if (saved.guessed && saved.guessedAtTiles !== null) {
        const w = saved.guessedAtTiles === 1 ? "tile" : "tiles";
        metaEl.textContent = `Guessed after ${saved.guessedAtTiles} ${w} · ${saved.tileSize}×${saved.tileSize}`;
      } else {
        metaEl.textContent = `Completed · ${saved.tileSize}×${saved.tileSize}`;
      }

      const factEl = document.createElement("span");
      factEl.className = "completed-map-fact";
      factEl.textContent = c.fact;

      card.appendChild(thumb);
      card.appendChild(nameEl);
      card.appendChild(metaEl);
      card.appendChild(factEl);

      card.addEventListener("click", () => {
        viewingArchivedCountryId = c.id === mysteryMapStore.currentCountryId ? null : c.id;
        completedGalleryOpen = false;
        ensureRailwayMap(c.id);
        renderRailwayMapView({ autoRunFinale: true });
      });

      completedMapsGridEl.appendChild(card);
    }
  }

  function renderRailwayMapView({ autoRunFinale = false } = {}) {
    const map = ensureRailwayMap();
    if (!map || !railwayMapGridEl) return;
    const country = getCountryMeta(map.countryId);
    if (!country) return;
    cancelMapLocoAnim();

    renderCompletedMapsGallery();

    const isViewingArchive = Boolean(viewingArchivedCountryId && viewingArchivedCountryId !== mysteryMapStore.currentCountryId);
    const totalTiles = map.tiles.length;
    const solvedCount = map.tiles.filter((t) => t.solved).length;
    const cleanCount = map.tiles.filter((t) => t.cleanSolve).length;
    const allSolved = solvedCount === totalTiles;
    const countryRevealed = Boolean(map.guessed || allSolved);
    const currentMapObj = mysteryMapStore && mysteryMapStore.maps ? mysteryMapStore.maps[mysteryMapStore.currentCountryId] : null;
    const currentIsCompleted = isCountryMapCompleted(currentMapObj);
    const nextUnplayedId = getNextUncompletedCountryId();

    if (mapArchiveBarEl) {
      mapArchiveBarEl.classList.toggle("hidden", !isViewingArchive);
    }
    if (mapSetupBarEl) {
      mapSetupBarEl.classList.toggle("hidden", isViewingArchive);
    }
    if (newMapBtnEl) {
      newMapBtnEl.classList.toggle("hidden", allSolved);
    }

    if (mapCountryTitleEl) {
      mapCountryTitleEl.textContent = countryRevealed ? country.answer : "Mystery Country";
    }
    if (mapProgressPillEl) {
      mapProgressPillEl.textContent = `${solvedCount} / ${totalTiles}`;
    }
    if (mapLevelPillEl) {
      mapLevelPillEl.textContent = allSolved
        ? `★ ${cleanCount} clean · ${map.tileSize}×${map.tileSize}`
        : `Next: ${map.currentLevel}/10 · Max ${map.maxLevel}/10`;
    }
    if (mapStatusLineEl) {
      if (allSolved) {
        mapStatusLineEl.textContent = `Journey complete (${map.tileSize}×${map.tileSize} Scenic) · ${cleanCount}/${totalTiles} clean 3-heart solves.`;
      } else {
        const nextTile = map.tiles[map.unlockedIndex];
        mapStatusLineEl.textContent = `Next station: ${nextTile.name} — tap to part the clouds!`;
      }
    }

    // Guess bar vs. Revealed stamp
    if (mapGuessBarEl) {
      mapGuessBarEl.classList.toggle("hidden", countryRevealed);
    }
    if (mapRevealedStampEl) {
      mapRevealedStampEl.classList.toggle("hidden", !countryRevealed);
      if (countryRevealed) {
        mapRevealedStampEl.textContent = "";
        const headline = document.createElement("span");
        const nameStrong = document.createElement("strong");
        nameStrong.textContent = country.answer;
        headline.appendChild(nameStrong);
        if (map.guessed && map.guessedAtTiles !== null) {
          const tileWord = map.guessedAtTiles === 1 ? "tile" : "tiles";
          headline.appendChild(
            document.createTextNode(
              allSolved
                ? ` — guessed after ${map.guessedAtTiles} ${tileWord}.`
                : ` — guessed after ${map.guessedAtTiles} ${tileWord}. Finish the remaining tiles to unlock the next map.`
            )
          );
        } else {
          headline.appendChild(document.createTextNode(" — destination unveiled."));
        }
        const factEl = document.createElement("span");
        factEl.className = "map-revealed-fact";
        factEl.textContent = country.fact;
        mapRevealedStampEl.appendChild(headline);
        mapRevealedStampEl.appendChild(factEl);
      }
    }

    mapSizeButtons.forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.mapSize) === mapSetupSize);
    });
    if (mapMaxLevelEl) {
      mapMaxLevelEl.value = String(mapSetupMaxLevel);
    }

    if (mapFinaleBannerEl) {
      mapFinaleBannerEl.classList.toggle("hidden", !allSolved);
      if (allSolved) {
        const canUnlockNext = currentIsCompleted && Boolean(nextUnplayedId);
        if (mapNextCountryBtnEl) {
          mapNextCountryBtnEl.classList.toggle("hidden", !canUnlockNext);
        }
        if (mapFinaleTextEl) {
          if (!nextUnplayedId && currentIsCompleted) {
            mapFinaleTextEl.textContent = `World Atlas complete! You've connected all ${getCountryCatalog().length} mystery countries!`;
          } else {
            mapFinaleTextEl.textContent = `All ${totalTiles} tiles across ${country.answer} connected (${cleanCount} clean 3-heart solves)!`;
          }
        }
      }
    }

    // Size the map frame gracefully for both tall portrait (3x5, 4x6) and wide landscape (6x3) countries
    if (mapFrameEl) {
      const idealWidth = Math.min(780, Math.max(360, Math.round((map.cols / map.rows) * 520)));
      mapFrameEl.style.maxWidth = `${idealWidth}px`;
    }
    railwayMapGridEl.style.gridTemplateColumns = `repeat(${map.cols}, 1fr)`;

    // Paint the accurate vintage country map underneath the entire grid
    const countrySrc = artAssetUrl(country.artKey, country.artFile);
    const cloudsSrc = artAssetUrl("map-clouds", "art/map-clouds.webp");
    railwayMapGridEl.style.backgroundImage = `url("${countrySrc}")`;

    const byPos = new Map();
    for (const t of map.tiles) {
      byPos.set(`${t.mr},${t.mc}`, t);
    }

    railwayMapGridEl.textContent = "";
    for (let mr = 0; mr < map.rows; mr++) {
      for (let mc = 0; mc < map.cols; mc++) {
        const tile = byPos.get(`${mr},${mc}`);
        const status = tile.solved
          ? "solved"
          : tile.index === map.unlockedIndex
            ? "unlocked"
            : "locked";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `map-tile ${status}`;
        btn.disabled = status === "locked";
        btn.title =
          status === "solved"
            ? `${tile.name} (Solved · ${tile.solvedLevel}/10) — click to replay`
            : status === "unlocked"
              ? `${tile.name} — click to play (${map.currentLevel}/10 Scenic)`
              : "Part earlier clouds along the railway to unlock";

        btn.innerHTML = renderMiniTileSvg(tile, status, map.tileSize);

        // Opaque continuous sea-of-clouds slice hides the country completely until solved!
        if (status !== "solved" && cloudsSrc) {
          btn.style.backgroundImage = `url("${cloudsSrc}")`;
          btn.style.backgroundSize = `${map.cols * 100}% ${map.rows * 100}%`;
          const px = map.cols > 1 ? (mc / (map.cols - 1)) * 100 : 0;
          const py = map.rows > 1 ? (mr / (map.rows - 1)) * 100 : 0;
          btn.style.backgroundPosition = `${px}% ${py}%`;
        }

        if (tile.cleanSolve) {
          const star = document.createElement("span");
          star.className = "map-tile-star";
          star.textContent = "★";
          star.title = "Solved cleanly with all 3 hearts";
          btn.appendChild(star);
        }

        if (status === "unlocked") {
          const cta = document.createElement("div");
          cta.className = "map-tile-cta";
          const pin = document.createElement("span");
          pin.className = "map-tile-pin";
          pin.textContent = tile.index === 0 ? "Start" : "Play";
          const nameEl = document.createElement("span");
          nameEl.className = "map-tile-name";
          nameEl.textContent = tile.name;
          cta.appendChild(pin);
          cta.appendChild(nameEl);
          btn.appendChild(cta);
        }

        if (status !== "locked") {
          btn.addEventListener("click", () => openMapTile(tile.index));
        }

        railwayMapGridEl.appendChild(btn);
      }
    }

    if (allSolved && autoRunFinale) {
      runMapFinaleTrain();
    }
  }

  function handleCountryGuessSubmit(e) {
    e.preventDefault();
    if (!railwayMap || !mapGuessInputEl || !window.TraxMaps) return;
    const rawGuess = mapGuessInputEl.value.trim();
    if (!rawGuess) return;
    const country = getCountryMeta(railwayMap.countryId);
    if (!country) return;

    mapGuessInputEl.blur();
    if (window.TraxMaps.isCorrectCountryGuess(country, rawGuess)) {
      const solvedCount = railwayMap.tiles.filter((t) => t.solved).length;
      railwayMap.guessed = true;
      railwayMap.guessedAtTiles = solvedCount;
      saveRailwayMap();
      mapGuessInputEl.value = "";
      if (mapGuessFeedbackEl) mapGuessFeedbackEl.textContent = "";
      SFX.whistle();
      renderRailwayMapView({ autoRunFinale: false });
    } else {
      railwayMap.guessAttempts = (railwayMap.guessAttempts || 0) + 1;
      saveRailwayMap();
      SFX.wrong();
      if (mapGuessFeedbackEl) {
        mapGuessFeedbackEl.textContent = `Not "${rawGuess}" — keep parting the clouds & watching the placenames!`;
      }
    }
  }

  function runMapFinaleTrain() {
    if (!railwayMap || !railwayMapGridEl) return;
    if (!railwayMap.tiles.every((t) => t.solved && t.solution)) return;
    cancelMapLocoAnim();

    const prevOverlay = railwayMapGridEl.querySelector(".map-loco-overlay");
    if (prevOverlay) prevOverlay.remove();

    const sz = railwayMap.tileSize;
    const totalW = railwayMap.cols * sz * 100;
    const totalH = railwayMap.rows * sz * 100;

    // Build ONE unbroken continuous centerline path across all 20 linked tiles!
    const segs = [];
    for (let i = 0; i < railwayMap.tiles.length; i++) {
      const t = railwayMap.tiles[i];
      const d = buildTileTrackPathD(t.solution, t.entryEdge, t.exitEdge, t.mc * sz * 100, t.mr * sz * 100);
      if (i === 0) {
        segs.push(d);
      } else {
        // Strip leading "M x y " so the path continues seamlessly without a break!
        segs.push(d.replace(/^M\s+[\d.\-]+\s+[\d.\-]+\s*/, ""));
      }
    }

    const overlay = document.createElementNS(SVG_NS, "svg");
    overlay.setAttribute("class", "map-loco-overlay");
    overlay.setAttribute("viewBox", `0 0 ${totalW} ${totalH}`);
    overlay.setAttribute("aria-hidden", "true");

    const pathEl = document.createElementNS(SVG_NS, "path");
    pathEl.setAttribute("d", segs.join(" "));
    pathEl.setAttribute("fill", "none");
    pathEl.setAttribute("stroke", "none");

    const scale = sz === 8 ? 2.8 : 2.2;

    // Soft sunlit trail painted behind Bella's Loco as it completes the full 20-tile journey
    const trailEl = document.createElementNS(SVG_NS, "path");
    trailEl.setAttribute("d", segs.join(" "));
    trailEl.setAttribute("fill", "none");
    trailEl.setAttribute("stroke", "rgba(253, 224, 71, 0.52)");
    trailEl.setAttribute("stroke-width", String(18 * scale));
    trailEl.setAttribute("stroke-linecap", "round");
    trailEl.setAttribute("stroke-linejoin", "round");

    const coach1G = document.createElementNS(SVG_NS, "g");
    coach1G.innerHTML = `<g transform="scale(${scale})">${coachGroupEl.innerHTML}</g>`;
    coach1G.style.display = "none";

    const coach2G = document.createElementNS(SVG_NS, "g");
    coach2G.innerHTML = `<g transform="scale(${scale})">${coachGroupEl.innerHTML}</g>`;
    coach2G.style.display = "none";

    const locoG = document.createElementNS(SVG_NS, "g");
    locoG.innerHTML = `<g transform="scale(${scale})">${locoGroupEl.innerHTML}</g>`;

    const puffsG = document.createElementNS(SVG_NS, "g");

    overlay.appendChild(pathEl);
    overlay.appendChild(trailEl);
    overlay.appendChild(coach2G);
    overlay.appendChild(coach1G);
    overlay.appendChild(locoG);
    overlay.appendChild(puffsG);
    railwayMapGridEl.appendChild(overlay);

    const totalLen = pathEl.getTotalLength();
    if (!totalLen) return;

    trailEl.setAttribute("stroke-dasharray", `${totalLen}`);
    trailEl.setAttribute("stroke-dashoffset", `${totalLen}`);

    // Start gently at the opening border, whistle, and chug across all 20 tiles
    SFX.whistle();
    const durationMs = Math.max(16000, Math.min(28000, totalLen * 0.65));
    const startTime = performance.now();
    let lastPuff = 0;

    function spawnMapPuff(pose, radius) {
      const rad = (pose.angle * Math.PI) / 180;
      const px = pose.x + Math.cos(rad) * 19 * scale;
      const py = pose.y + Math.sin(rad) * 19 * scale;
      const puff = document.createElementNS(SVG_NS, "circle");
      puff.setAttribute("class", "steam-puff");
      puff.setAttribute("cx", px.toFixed(1));
      puff.setAttribute("cy", py.toFixed(1));
      puff.setAttribute("r", String(radius));
      puff.setAttribute("fill", "rgba(255, 255, 255, 0.92)");
      puff.setAttribute("stroke", "rgba(186, 204, 218, 0.65)");
      puff.setAttribute("stroke-width", String(1.2 * scale));
      puffsG.appendChild(puff);
      setTimeout(() => {
        if (puff.parentNode) puff.parentNode.removeChild(puff);
      }, 980);
    }

    function tick(now) {
      if (!mapViewOpen || !overlay.isConnected) {
        mapLocoRafId = null;
        return;
      }
      const rawT = Math.min(1, (now - startTime) / durationMs);
      // Smooth ease-in at Start Station and ease-out arriving at Grand Terminus
      const eased =
        rawT < 0.04
          ? (rawT / 0.04) * (rawT / 0.04) * 0.04
          : rawT > 0.96
            ? 1 - Math.pow((1 - rawT) / 0.04, 2) * 0.04
            : rawT;

      const d = eased * totalLen;
      const pose = samplePoseAt(pathEl, d, totalLen);
      applyGroupPose(locoG, pose);
      trailEl.setAttribute("stroke-dashoffset", String(Math.max(0, totalLen - d)));

      const c1Dist = d - 56 * scale;
      if (c1Dist >= 0) {
        coach1G.style.display = "";
        applyGroupPose(coach1G, samplePoseAt(pathEl, c1Dist, totalLen));
      } else {
        coach1G.style.display = "none";
      }

      const c2Dist = d - 106 * scale;
      if (c2Dist >= 0) {
        coach2G.style.display = "";
        applyGroupPose(coach2G, samplePoseAt(pathEl, c2Dist, totalLen));
      } else {
        coach2G.style.display = "none";
      }

      if (now - lastPuff >= 220) {
        lastPuff = now;
        spawnMapPuff(pose, 6.5 * scale);
        SFX.chuff(true);
      }

      if (rawT < 1) {
        mapLocoRafId = requestAnimationFrame(tick);
      } else {
        mapLocoRafId = null;
        // Celebratory whistle & cheerful steam puffs at Grand Terminus!
        SFX.whistle();
        spawnMapPuff(pose, 8 * scale);
        setTimeout(() => {
          if (mapViewOpen && overlay.isConnected) spawnMapPuff(pose, 7 * scale);
        }, 260);
      }
    }

    mapLocoRafId = requestAnimationFrame(tick);
  }

  function showMapView({ autoRunFinale = false } = {}) {
    mapViewOpen = true;
    if (mapViewEl) mapViewEl.classList.remove("hidden");
    if (puzzleWorkspaceEl) puzzleWorkspaceEl.classList.add("hidden");
    if (mapNavBtnEl) {
      mapNavBtnEl.classList.add("active");
      mapNavBtnEl.setAttribute("aria-pressed", "true");
    }
    pauseTimer();
    renderRailwayMapView({ autoRunFinale });
  }

  function hideMapView() {
    mapViewOpen = false;
    completedGalleryOpen = false;
    cancelMapLocoAnim();
    if (mapViewEl) mapViewEl.classList.add("hidden");
    if (puzzleWorkspaceEl) puzzleWorkspaceEl.classList.remove("hidden");
    if (mapNavBtnEl) {
      mapNavBtnEl.classList.remove("active");
      mapNavBtnEl.setAttribute("aria-pressed", "false");
    }
    fitBoardToViewport();
  }

  async function openMapTile(tileIndex) {
    const map = ensureRailwayMap();
    if (!map) return;
    const tile = map.tiles[tileIndex];
    if (!tile) return;

    hideMapView();
    const totalTiles = map.tiles.length;
    const targetLevel = tile.solved && tile.solvedLevel ? tile.solvedLevel : map.currentLevel;
    setFeedback(`Loading ${tile.name} (${tile.index + 1}/${totalTiles}) · ${targetLevel}/10 Scenic…`);
    await new Promise((resolve) => setTimeout(resolve, 12));

    try {
      const data = window.TraxEngine.generatePuzzle({
        seed: tile.seed,
        size: map.tileSize,
        level: targetLevel,
        scenic: true,
        fixedStart: { coord: tile.entryCoord, edge: tile.entryEdge },
        fixedEnd: { coord: tile.exitCoord, edge: tile.exitEdge },
      });
      state = buildInitialState(data);
      state.mapTileIndex = tile.index;
      setActiveSizeButton(data.size);
      setActiveLevelControl(data.level);
      setScenicMode(true, { reload: false });
      renderAll();
      updateMapPlayBar();
      syncLocomotive({ reset: true });
      resetTimerForPuzzle();
      setFeedback(
        `${tile.name} (${tile.index + 1}/${totalTiles}): connect S to E to part the clouds on this stretch!`
      );
    } catch (err) {
      setFeedback(err?.message || "Could not load map tile.", "error");
    }
  }

  async function loadPuzzle(
    seed = null,
    level = currentLevel,
    size = currentSize,
    { isBackNav = false, scenic = scenicMode } = {}
  ) {
    hideMapView();
    exitMapTileMode();
    const prevCode = isBackNav ? null : currentPuzzleCode();
    const isScenic = Boolean(scenic);
    const modeTag = isScenic ? " Scenic" : "";
    setFeedback(`Generating ${size}×${size}${modeTag} · ${level}/10 (${LEVEL_LABELS[level] || ""}) puzzle…`);
    if (useLocalEngine()) {
      // Yield one frame so the loading feedback renders before generating
      await new Promise((resolve) => setTimeout(resolve, 12));
      try {
        const data = window.TraxEngine.generatePuzzle({ seed, size, level, scenic: isScenic });
        state = buildInitialState(data);
        setActiveSizeButton(data.size);
        setActiveLevelControl(data.level);
        setScenicMode(Boolean(data.scenic), { reload: false });
        recordPuzzleInHistory(data, { pushPrevFrom: prevCode });
        renderAll();
        syncLocomotive({ reset: true });
        resetTimerForPuzzle();
        setFeedback(
          isTouchUI
            ? "Drag from any track square to lay rails, or switch Tap mode below."
            : "Drag from any track square (or Shift + Arrows) to lay rails; Y = Track, X = Empty."
        );
      } catch (err) {
        setFeedback(err?.message || "Failed to generate puzzle.", "error");
      }
      return;
    }

    const params = new URLSearchParams();
    params.set("size", String(size));
    params.set("level", String(level));
    if (isScenic) {
      params.set("scenic", "1");
    }
    if (seed !== null) {
      params.set("seed", String(seed));
    }
    const url = `/api/puzzle?${params.toString()}`;
    try {
      const resp = await fetch(url);
      const data = await resp.json();
      if (!resp.ok) {
        setFeedback(data.error || "Failed to load puzzle.", "error");
        return;
      }
      state = buildInitialState(data);
      setActiveSizeButton(data.size);
      setActiveLevelControl(data.level);
      setScenicMode(Boolean(data.scenic), { reload: false });
      recordPuzzleInHistory(data, { pushPrevFrom: prevCode });
      renderAll();
      syncLocomotive({ reset: true });
      resetTimerForPuzzle();
      setFeedback(
        isTouchUI
          ? "Drag from any track square to lay rails, or switch Tap mode below."
          : "Drag from any track square (or Shift + Arrows) to lay rails; Y = Track, X = Empty."
      );
    } catch (err) {
      setFeedback("Could not connect to proto_server.py.", "error");
    }
  }

  // ---- Events ----

  function isRulesOpen() {
    return Boolean(rulesModalEl && !rulesModalEl.classList.contains("hidden"));
  }

  function openRulesModal() {
    if (!rulesModalEl) return;
    if (timerState.running) pauseTimer();
    rulesModalEl.classList.remove("hidden");
    if (rulesOkBtnEl) rulesOkBtnEl.focus();
  }

  function closeRulesModal() {
    if (!rulesModalEl) return;
    rulesModalEl.classList.add("hidden");
    if (timerState.enabled && state && state.status === "playing") resumeTimer();
    if (rulesBtnEl) rulesBtnEl.focus();
  }

  window.addEventListener("keydown", (e) => {
    if (isRulesOpen()) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeRulesModal();
      }
      return;
    }
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT")) {
      return;
    }
    if (mapViewOpen || !state) return;

    if (ARROW_TO_DIR[e.key]) {
      e.preventDefault();
      if (e.shiftKey) {
        extendTrack(ARROW_TO_DIR[e.key]);
      } else {
        moveSelection(ARROW_TO_DIR[e.key]);
      }
      return;
    }

    if (state.status !== "playing") return;

    const lower = e.key.toLowerCase();
    if (lower === "x") {
      e.preventDefault();
      markNotOccupied();
    } else if (lower === "y") {
      e.preventDefault();
      markOccupied();
    } else if ((e.key === "Backspace" || e.key === "Delete") && isFreePlay() && state.selected) {
      e.preventDefault();
      removeAtCell(state.selected[0], state.selected[1]);
    }
  });

  function setActiveTapMode(mode) {
    tapMode = mode;
    modeButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mode === mode);
    });
    const removeNote = isFreePlay() ? " (or tap existing pieces to remove)" : "";
    if (mode === "y") {
      setFeedback(
        isTouchUI
          ? `Tap: Track — tap grass to mark track${removeNote}, or drag from track to lay rails.`
          : `Tap: Track (Y) — click grass to mark track${removeNote}, or drag from track to lay rails.`
      );
    } else if (mode === "x") {
      setFeedback(
        isTouchUI
          ? `Tap: Empty — tap grass to mark empty${removeNote}, or drag from track to lay rails.`
          : `Tap: Empty (X) — click grass to mark empty${removeNote}, or drag from track to lay rails.`
      );
    } else {
      setFeedback(
        isTouchUI
          ? "Drag from any track square to lay rails, or tap a square to select it."
          : "Drag from any track square (or press Shift + Arrows) to lay rails; click to select."
      );
    }
  }

  function handleBoardPointerMove(e) {
    if (activePointers.size > 1) {
      dragState.active = false;
      dragState.pointerId = null;
      return;
    }
    if (!dragState.active || e.pointerId !== dragState.pointerId) return;
    if (!state || state.status !== "playing") {
      dragState.active = false;
      return;
    }

    const hit = document.elementFromPoint(e.clientX, e.clientY);
    const cellEl = hit && hit.closest ? hit.closest(".cell") : null;
    if (!cellEl) return;

    const nr = Number(cellEl.dataset.r);
    const nc = Number(cellEl.dataset.c);
    if (nr === dragState.lastR && nc === dragState.lastC) return;

    const dr = nr - dragState.lastR;
    const dc = nc - dragState.lastC;
    if (Math.abs(dr) + Math.abs(dc) !== 1) return;

    const fromKey = cellKey(dragState.lastR, dragState.lastC);
    if (!state.occupied.has(fromKey)) {
      // Only extend tracks when dragging out of a cell that already has track
      return;
    }

    const dir = dr === -1 ? "N" : dr === 1 ? "S" : dc === -1 ? "W" : "E";
    state.selected = [dragState.lastR, dragState.lastC];
    const livesBefore = state.lives;
    const edgesBefore = state.edges.size;
    dragState.didDragExtend = true;
    extendTrack(dir);

    // Stop drag immediately on mistake or blocked move so one slip never costs multiple lives
    if (
      !state ||
      state.status !== "playing" ||
      state.lives < livesBefore ||
      (state.edges.size === edgesBefore && !(state.selected && state.selected[0] === nr && state.selected[1] === nc))
    ) {
      dragState.active = false;
      return;
    }

    if (state.selected && state.selected[0] === nr && state.selected[1] === nc) {
      dragState.lastR = nr;
      dragState.lastC = nc;
    }
  }

  function handleBoardPointerEnd(e) {
    activePointers.delete(e.pointerId);
    if (!dragState.active || e.pointerId !== dragState.pointerId) return;
    const wasDrag = dragState.didDragExtend;
    const r = dragState.lastR;
    const c = dragState.lastC;
    dragState.active = false;
    dragState.pointerId = null;

    if (!wasDrag && state && state.status === "playing") {
      const key = cellKey(r, c);
      if (isFreePlay() && tapMode !== "select") {
        // In Free Play Tap modes (Track / Empty), tapping an X or track piece removes it
        if (state.empty.has(key) || state.occupied.has(key)) {
          removeAtCell(r, c);
          return;
        }
      }
      if (tapMode === "y" && !state.occupied.has(key) && !state.empty.has(key) && !state.obstacles.has(key)) {
        markOccupied();
      } else if (tapMode === "x" && !state.occupied.has(key) && !state.empty.has(key) && !state.obstacles.has(key)) {
        markNotOccupied();
      }
    }
  }

  boardEl.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    activePointers.add(e.pointerId);
    // Two or more fingers = user is pinching to zoom; cancel drag and let browser handle it
    if (activePointers.size > 1) {
      dragState.active = false;
      dragState.pointerId = null;
      return;
    }
    if (e.pointerType === "touch" && !isTouchUI) {
      isTouchUI = true;
      applyDeviceLabels();
      renderTimerButton();
    } else if (e.pointerType === "mouse" && isTouchUI) {
      isTouchUI = false;
      applyDeviceLabels();
      renderTimerButton();
    }
    const cellEl = e.target && e.target.closest ? e.target.closest(".cell") : null;
    if (!cellEl) return;
    const active = document.activeElement;
    if (active && active !== document.body && typeof active.blur === "function") {
      active.blur();
    }
    if (e.pointerType !== "touch") {
      e.preventDefault();
    }
    const r = Number(cellEl.dataset.r);
    const c = Number(cellEl.dataset.c);
    dragState.active = true;
    dragState.pointerId = e.pointerId;
    dragState.lastR = r;
    dragState.lastC = c;
    dragState.didDragExtend = false;
    selectCell(r, c);
  });

  boardEl.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches && e.touches.length > 1) {
        dragState.active = false;
        dragState.pointerId = null;
      }
    },
    { passive: true }
  );

  window.addEventListener("resize", fitBoardToViewport, { passive: true });
  window.addEventListener("orientationchange", () => setTimeout(fitBoardToViewport, 80), { passive: true });

  boardEl.addEventListener("contextmenu", (e) => {
    const cellEl = e.target && e.target.closest ? e.target.closest(".cell") : null;
    if (!cellEl) return;
    e.preventDefault();
    if (!state || state.status !== "playing") return;
    selectCell(Number(cellEl.dataset.r), Number(cellEl.dataset.c));
    markNotOccupied();
  });

  window.addEventListener("pointermove", handleBoardPointerMove, { passive: true });
  window.addEventListener("pointerup", handleBoardPointerEnd);
  window.addEventListener("pointercancel", handleBoardPointerEnd);

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => setActiveTapMode(btn.dataset.mode));
  });

  document.getElementById("btn-new").addEventListener("click", () => loadPuzzle());
  document.getElementById("btn-restart").addEventListener("click", restartPuzzle);
  document.getElementById("btn-reveal").addEventListener("click", revealSolution);

  if (prevBtnEl) {
    prevBtnEl.addEventListener("click", () => {
      if (navBackStack.length === 0) return;
      const prevCode = navBackStack.pop();
      updateNavButtons();
      jumpToCode(prevCode, { isBackNav: true });
    });
  }

  seedDisplayEl.addEventListener("click", async () => {
    const code = currentPuzzleCode();
    if (!code) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        const tmp = document.createElement("textarea");
        tmp.value = code;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand("copy");
        document.body.removeChild(tmp);
      }
      seedDisplayEl.classList.add("copied");
      seedDisplayEl.textContent = "Copied!";
      setFeedback(`Copied puzzle code ${code} — paste it into Load anytime to replay this exact puzzle.`, "ok");
      setTimeout(() => {
        seedDisplayEl.classList.remove("copied");
        if (state) seedDisplayEl.textContent = currentPuzzleCode();
      }, 1300);
    } catch (_) {
      setFeedback(`Puzzle code: ${code}`);
    }
  });

  if (bookmarkBtnEl) {
    bookmarkBtnEl.addEventListener("click", () => {
      toggleBookmarkCode(currentPuzzleCode());
    });
  }

  if (timerBtnEl) {
    timerBtnEl.addEventListener("click", toggleTimer);
  }
  if (rulesBtnEl) {
    rulesBtnEl.addEventListener("click", openRulesModal);
  }
  if (rulesCloseBtnEl) {
    rulesCloseBtnEl.addEventListener("click", closeRulesModal);
  }
  if (rulesOkBtnEl) {
    rulesOkBtnEl.addEventListener("click", closeRulesModal);
  }
  if (rulesModalEl) {
    rulesModalEl.addEventListener("click", (e) => {
      if (e.target === rulesModalEl) closeRulesModal();
    });
  }

  if (soundBtnEl) {
    soundBtnEl.addEventListener("click", () => {
      soundMuted = !soundMuted;
      try {
        localStorage.setItem(SOUND_KEY, soundMuted ? "1" : "0");
      } catch (_) {}
      updateSoundButton();
      if (!soundMuted) {
        SFX.markY();
      }
    });
  }

  historyTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      historyTab = tab.dataset.tab;
      historyTabs.forEach((t) => {
        const active = t.dataset.tab === historyTab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", String(active));
      });
      renderHistory();
    });
  });

  function setActivePlayMode(mode, { restart = false } = {}) {
    playMode = mode === "free" ? "free" : "lives";
    try {
      localStorage.setItem(PLAY_MODE_KEY, playMode);
    } catch (_) {}
    playModeButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.playMode === playMode);
    });
    if (restart && state) {
      restartPuzzle();
      if (isFreePlay()) {
        setFeedback("Free Play mode — no lives lost! Switch to a Tap mode to remove track or ×.");
      } else {
        setFeedback("3 Lives mode — wrong moves cost a heart and don't show.");
      }
    }
  }

  playModeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.playMode === playMode) return;
      setActivePlayMode(btn.dataset.playMode, { restart: true });
    });
  });

  if (scenicBtnEl) {
    scenicBtnEl.addEventListener("click", () => {
      scenicBtnEl.blur();
      hideMapView();
      exitMapTileMode();
      setScenicMode(!scenicMode, { reload: true });
    });
  }

  if (mapNavBtnEl) {
    mapNavBtnEl.addEventListener("click", () => {
      mapNavBtnEl.blur();
      if (mapViewOpen) {
        hideMapView();
      } else {
        const map = ensureRailwayMap();
        const allDone = Boolean(map && map.tiles.every((t) => t.solved && t.solution));
        showMapView({ autoRunFinale: allDone });
      }
    });
  }

  if (mapCloseBtnEl) {
    mapCloseBtnEl.addEventListener("click", () => {
      hideMapView();
      if (state && state.mapTileIndex !== null) {
        exitMapTileMode();
        loadPuzzle();
      }
    });
  }

  mapSizeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      mapSetupSize = Number(btn.dataset.mapSize) === 8 ? 8 : 6;
      mapSizeButtons.forEach((b) => b.classList.toggle("active", Number(b.dataset.mapSize) === mapSetupSize));
    });
  });

  if (mapMaxLevelEl) {
    mapMaxLevelEl.addEventListener("change", () => {
      mapSetupMaxLevel = Math.max(2, Math.min(10, Number(mapMaxLevelEl.value) || 7));
      mapMaxLevelEl.blur();
    });
  }

  function startFreshRailwayMap() {
    if (viewingArchivedCountryId) return;
    if (railwayMap && railwayMap.unlockedIndex > 0 && railwayMap.unlockedIndex < railwayMap.tiles.length) {
      const ok = window.confirm(
        `Restart this mystery journey (${mapSetupSize}×${mapSetupSize}, max ${mapSetupMaxLevel}/10)? Your current progress (${railwayMap.unlockedIndex}/${railwayMap.tiles.length}) will be reset.`
      );
      if (!ok) return;
    }
    const targetId = mysteryMapStore ? mysteryMapStore.currentCountryId : null;
    createNewRailwayMap({ countryId: targetId, tileSize: mapSetupSize, maxLevel: mapSetupMaxLevel });
    exitMapTileMode();
    if (mapGuessFeedbackEl) mapGuessFeedbackEl.textContent = "";
    if (mapGuessInputEl) mapGuessInputEl.value = "";
    renderRailwayMapView();
  }

  if (mapGuessFormEl) {
    mapGuessFormEl.addEventListener("submit", handleCountryGuessSubmit);
  }

  if (completedMapsBtnEl) {
    completedMapsBtnEl.addEventListener("click", () => {
      completedGalleryOpen = !completedGalleryOpen;
      renderCompletedMapsGallery();
    });
  }
  if (closeCompletedBtnEl) {
    closeCompletedBtnEl.addEventListener("click", () => {
      completedGalleryOpen = false;
      renderCompletedMapsGallery();
    });
  }
  if (backCurrentMapBtnEl) {
    backCurrentMapBtnEl.addEventListener("click", () => {
      viewingArchivedCountryId = null;
      completedGalleryOpen = false;
      ensureRailwayMap(mysteryMapStore ? mysteryMapStore.currentCountryId : null);
      renderRailwayMapView({ autoRunFinale: false });
    });
  }

  if (newMapBtnEl) {
    newMapBtnEl.addEventListener("click", startFreshRailwayMap);
  }
  if (mapNextCountryBtnEl) {
    mapNextCountryBtnEl.addEventListener("click", advanceToNextMysteryCountry);
  }
  if (mapReplayBtnEl) {
    mapReplayBtnEl.addEventListener("click", runMapFinaleTrain);
  }

  if (backToMapBtnEl) {
    backToMapBtnEl.addEventListener("click", () => {
      const allDone = Boolean(railwayMap && railwayMap.unlockedIndex >= railwayMap.tiles.length);
      showMapView({ autoRunFinale: allDone && state && state.status === "won" });
    });
  }

  if (mapHintBtnEl) {
    mapHintBtnEl.addEventListener("click", applyMapSceneryHint);
  }

  if (mapNextBtnEl) {
    mapNextBtnEl.addEventListener("click", () => {
      if (!railwayMap) return;
      if (railwayMap.unlockedIndex >= railwayMap.tiles.length) {
        showMapView({ autoRunFinale: true });
      } else {
        openMapTile(railwayMap.unlockedIndex);
      }
    });
  }

  sizeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const sz = Number(btn.dataset.size);
      setActiveSizeButton(sz);
      loadPuzzle(null, currentLevel, sz);
    });
  });

  if (levelSelectEl) {
    levelSelectEl.addEventListener("change", () => {
      const lvl = Number(levelSelectEl.value);
      levelSelectEl.blur();
      setActiveLevelControl(lvl);
      loadPuzzle(null, lvl, currentSize);
    });
  }

  bannerEl.addEventListener("click", (e) => {
    const action = e.target?.dataset?.banner;
    if (action === "replay") runVictoryTrain();
    if (action === "new") loadPuzzle();
    if (action === "restart") restartPuzzle();
    if (action === "reveal") revealSolution();
    if (action === "hint") applyMapSceneryHint();
    if (action === "map") showMapView({ autoRunFinale: false });
  });

  seedFormEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const raw = seedInputEl.value.trim();
    if (!raw) return;
    seedInputEl.blur();
    jumpToCode(raw);
    seedInputEl.value = "";
  });

  // ---- PWA Install Prompt & Automatic Update Notification ----
  let deferredInstallPrompt = null;
  let waitingWorker = null;
  let reloadingForUpdate = false;

  function showUpdateBanner(worker) {
    waitingWorker = worker;
    if (updateBannerEl) {
      updateBannerEl.classList.remove("hidden");
    }
  }

  if (updateNowBtnEl) {
    updateNowBtnEl.addEventListener("click", () => {
      if (waitingWorker) {
        waitingWorker.postMessage({ type: "SKIP_WAITING" });
      } else {
        window.location.reload();
      }
    });
  }

  if (updateLaterBtnEl) {
    updateLaterBtnEl.addEventListener("click", () => {
      if (updateBannerEl) updateBannerEl.classList.add("hidden");
    });
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (installBtnEl) installBtnEl.classList.remove("hidden");
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    if (installBtnEl) installBtnEl.classList.add("hidden");
  });

  if (installBtnEl) {
    installBtnEl.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      try {
        await deferredInstallPrompt.userChoice;
      } catch (_) {}
      deferredInstallPrompt = null;
      installBtnEl.classList.add("hidden");
    });
  }

  // Register offline Service Worker when hosted over HTTPS / localhost (skip standalone file://)
  if (
    window.TRAX_STANDALONE !== true &&
    "serviceWorker" in navigator &&
    (window.location.protocol === "https:" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1")
  ) {
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloadingForUpdate) return;
      reloadingForUpdate = true;
      window.location.reload();
    });

    window.addEventListener("load", async () => {
      try {
        const reg = await navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" });

        // If an update is already waiting from a previous background check, offer it immediately
        if (reg.waiting && navigator.serviceWorker.controller) {
          showUpdateBanner(reg.waiting);
        }

        reg.addEventListener("updatefound", () => {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener("statechange", () => {
            if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
              showUpdateBanner(newWorker);
            }
          });
        });

        // Check for updates whenever the user brings the installed app back to the foreground
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") {
            reg.update().catch(() => {});
          }
        });
      } catch (_) {
        // Ignore service worker errors
      }
    });
  }

  // Boot: restore puzzle from URL hash (#8-L5-42 or #10S-L5-42) if provided, else generate fresh
  populateCountrySuggestions();
  applyDeviceLabels();
  setActivePlayMode(playMode, { restart: false });
  setScenicMode(scenicMode, { reload: false });
  updateSoundButton();
  renderTimerButton();
  renderHistory();
  updateNavButtons();
  const initialFromHash = parsePuzzleCode(window.location.hash);
  if (initialFromHash) {
    setActiveSizeButton(initialFromHash.size);
    setActiveLevelControl(initialFromHash.level);
    setScenicMode(initialFromHash.scenic, { reload: false });
    loadPuzzle(initialFromHash.seed, initialFromHash.level, initialFromHash.size, {
      isBackNav: true,
      scenic: initialFromHash.scenic,
    });
  } else {
    setActiveLevelControl(currentLevel);
    loadPuzzle();
  }
})();
