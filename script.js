(function () {
  'use strict';

  const CANVAS_WIDTH = 1280;
  const CANVAS_HEIGHT = 720;
  const GAME_TITLE = 'GLYPH HELIOSTAT';
  const GAME_SUBTITLE = 'Catch the sun in your mission, wake glyph stones before the eclipse';
  const STORAGE_KEY = 'glyph_heliostat_records_v1';
  const THEME_STORAGE_KEY = 'glyph_heliostat_theme_v1';
  const SOUND_STORAGE_KEY = 'glyph_heliostat_sound_v1';

  const CHARMS = Object.freeze({
    sunLock: Object.freeze({
      key: 'Q',
      name: 'Sun Lock',
      description: 'Automatic sun tracking'
    }),
    skyWard: Object.freeze({
      key: 'E',
      name: 'Sky Ward',
      description: 'Shields against wind and cloud'
    })
  });

  const CHAPTERS = Object.freeze([
    Object.freeze({
      id: 1,
      title: 'First Light',
      summary: '2 mirrors, 2 stationary glyphs at dawn',
      mirrors: 2,
      glyphs: 2,
      parSeconds: 45,
      movingGlyphs: false,
      decay: false,
      wind: false,
      clouds: false,
      eclipse: false,
      charms: Object.freeze([])
    }),
    Object.freeze({
      id: 2,
      title: 'Wandering Glyphs',
      summary: 'Moving glyphs · introduces Sun Lock (Q)',
      mirrors: 2,
      glyphs: 2,
      parSeconds: 55,
      movingGlyphs: true,
      decay: false,
      wind: false,
      clouds: false,
      eclipse: false,
      charms: Object.freeze(['sunLock'])
    }),
    Object.freeze({
      id: 3,
      title: 'The Hungry Stones',
      summary: '3 mirrors · moving glyphs lose charge unlit',
      mirrors: 3,
      glyphs: 3,
      parSeconds: 65,
      movingGlyphs: true,
      decay: true,
      wind: false,
      clouds: false,
      eclipse: false,
      charms: Object.freeze(['sunLock'])
    }),
    Object.freeze({
      id: 4,
      title: 'The Haboob',
      summary: 'Wind shifts mirrors · introduces Sky Ward (E)',
      mirrors: 3,
      glyphs: 3,
      parSeconds: 75,
      movingGlyphs: true,
      decay: true,
      wind: true,
      clouds: false,
      eclipse: false,
      charms: Object.freeze(['sunLock', 'skyWard'])
    }),
    Object.freeze({
      id: 5,
      title: 'The Eclipse',
      summary: '4 moving glyphs, strong wind, clouds & eclipse',
      mirrors: 3,
      glyphs: 4,
      parSeconds: 90,
      movingGlyphs: true,
      decay: true,
      wind: true,
      clouds: true,
      eclipse: true,
      charms: Object.freeze(['sunLock', 'skyWard'])
    })
  ]);

  const CANVAS_PALETTES = Object.freeze({
    dark: Object.freeze({
      skyTop: '#1b1f33',
      skyMidA: '#55352c',
      skyMidB: '#bc7335',
      skyLow: '#e8ba66',
      skyBottom: '#c58438',
      duneFar: '#9c5f2b',
      duneMid: '#71421e',
      floorTop: '#513016',
      floorBottom: '#2d1a0b',
      pylon: '#412612',
      pylonCornice: '#633b1d',
      pylonNiche: '#26160a',
      pillar: '#4f2f16',
      pillarCap: '#6d411f',
      seam: 'rgba(246, 213, 152, 0.14)',
      ring: 'rgba(246, 213, 152, 0.28)',
      titleShadow: 'rgba(28, 15, 6, 0.88)',
      titleTop: '#fff5d1',
      titleMid: '#f2c46d',
      titleLow: '#c88031',
      subtitle: 'rgba(253, 241, 214, 0.90)',
      rule: 'rgba(246, 213, 152, 0.55)',
      corner: 'rgba(246, 213, 152, 0.24)'
    }),
    light: Object.freeze({
      skyTop: '#6d91b5',
      skyMidA: '#cf9e69',
      skyMidB: '#f0c678',
      skyLow: '#fae0a2',
      skyBottom: '#e9bd6e',
      duneFar: '#d19854',
      duneMid: '#b57b3c',
      floorTop: '#8e5a2b',
      floorBottom: '#5e3a1a',
      pylon: '#7d4d24',
      pylonCornice: '#a36932',
      pylonNiche: '#4a2b12',
      pillar: '#8d5829',
      pillarCap: '#b37538',
      seam: 'rgba(255, 240, 200, 0.22)',
      ring: 'rgba(255, 236, 178, 0.42)',
      titleShadow: 'rgba(66, 36, 12, 0.65)',
      titleTop: '#fffbe8',
      titleMid: '#ffe194',
      titleLow: '#d99335',
      subtitle: 'rgba(255, 248, 228, 0.96)',
      rule: 'rgba(255, 238, 188, 0.72)',
      corner: 'rgba(255, 238, 188, 0.38)'
    })
  });

  function safeReadStorage(key, fallback) {
    try {
      const value = window.localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch (_) {
      return fallback;
    }
  }

  function safeWriteStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {
      // Storage may be unavailable in restricted contexts.
    }
  }

  function loadRecords() {
    const defaultRecords = {
      unlockedChapter: 1,
      chapters: {}
    };
    const raw = safeReadStorage(STORAGE_KEY, '');
    if (!raw) return defaultRecords;
    try {
      const parsed = JSON.parse(raw);
      return {
        unlockedChapter: Math.max(1, Math.min(CHAPTERS.length, Number(parsed.unlockedChapter) || 1)),
        chapters: parsed.chapters && typeof parsed.chapters === 'object' ? parsed.chapters : {}
      };
    } catch (_) {
      return defaultRecords;
    }
  }

  const canvas = document.getElementById('gameCanvas');
  if (!canvas) {
    throw new Error('Canvas element #gameCanvas was not found.');
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to acquire 2D rendering context.');
  }

  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  const ui = {
    root: document.documentElement,
    btnStart: document.getElementById('btnStart'),
    btnRestart: document.getElementById('btnRestart'),
    btnPause: document.getElementById('btnPause'),
    btnChapter: document.getElementById('btnChapter'),
    btnSound: document.getElementById('btnSound'),
    soundLabel: document.getElementById('soundLabel'),
    btnResults: document.getElementById('btnResults'),
    btnTheme: document.getElementById('btnTheme'),
    themeIcon: document.getElementById('themeIcon'),
    themeText: document.getElementById('themeText'),
    statusText: document.getElementById('statusText'),
    chapterPanel: document.getElementById('chapterPanel'),
    chapterGrid: document.getElementById('chapterGrid'),
    resultsPanel: document.getElementById('resultsPanel'),
    resultsSummary: document.getElementById('resultsSummary'),
    resultsList: document.getElementById('resultsList'),
    resultsRetryBtn: document.getElementById('resultsRetryBtn'),
    resultsNextBtn: document.getElementById('resultsNextBtn'),
    pauseBanner: document.getElementById('pauseBanner')
  };

  const savedTheme = safeReadStorage(THEME_STORAGE_KEY, 'dark');
  const savedSound = safeReadStorage(SOUND_STORAGE_KEY, 'on');

  const state = {
    phase: 'ready', // 'ready' | 'active' | 'paused'
    openPanel: null, // null | 'chapterPanel' | 'resultsPanel'
    elapsed: 0,
    runTime: 0,
    lastFrameTime: 0,
    animationFrameId: null,
    selectedChapterIndex: 0,
    theme: savedTheme === 'light' ? 'light' : 'dark',
    soundEnabled: savedSound !== 'off',
    records: loadRecords(),
    audioCtx: null,
    storageKey: STORAGE_KEY,
    chapters: CHAPTERS,
    charms: CHARMS
  };

  function playTone(freq, duration = 0.08, type = 'sine', volume = 0.045) {
    if (!state.soundEnabled) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      if (!state.audioCtx) {
        state.audioCtx = new AudioCtx();
      }
      if (state.audioCtx.state === 'suspended') {
        state.audioCtx.resume().catch(() => {});
      }
      const osc = state.audioCtx.createOscillator();
      const gain = state.audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, state.audioCtx.currentTime);
      gain.gain.setValueAtTime(volume, state.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, state.audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(state.audioCtx.destination);
      osc.start();
      osc.stop(state.audioCtx.currentTime + duration);
    } catch (_) {
      // Ignore audio errors in environments without audio hardware.
    }
  }

  function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    if (ui.root && ui.root.setAttribute) {
      ui.root.setAttribute('data-theme', state.theme);
    }
    if (ui.themeIcon) {
      ui.themeIcon.textContent = state.theme === 'dark' ? '☀' : '☾';
    }
    if (ui.themeText) {
      ui.themeText.textContent = state.theme === 'dark' ? 'Light' : 'Dark';
    }
    if (ui.btnTheme) {
      ui.btnTheme.setAttribute('aria-pressed', state.theme === 'light' ? 'true' : 'false');
    }
    safeWriteStorage(THEME_STORAGE_KEY, state.theme);
  }

  function applySoundUI() {
    if (ui.soundLabel) {
      ui.soundLabel.textContent = state.soundEnabled ? 'Sound' : 'Muted';
    }
    if (ui.btnSound) {
      ui.btnSound.setAttribute('aria-pressed', state.soundEnabled ? 'true' : 'false');
      ui.btnSound.classList.toggle('gold-btn--muted', !state.soundEnabled);
    }
  }

  function updateStatusUI() {
    const ch = CHAPTERS[state.selectedChapterIndex];
    const phaseLabel =
      state.phase === 'active'
        ? 'Active'
        : state.phase === 'paused'
          ? 'Paused'
          : 'Ready';

    if (ui.statusText) {
      ui.statusText.textContent = `Chapter ${ch.id}: ${ch.title} · ${phaseLabel}`;
    }

    if (ui.btnPause) {
      ui.btnPause.setAttribute('aria-pressed', state.phase === 'paused' ? 'true' : 'false');
      ui.btnPause.classList.toggle('gold-btn--active', state.phase === 'paused');
    }
    if (ui.btnChapter) {
      ui.btnChapter.setAttribute('aria-expanded', state.openPanel === 'chapterPanel' ? 'true' : 'false');
      ui.btnChapter.classList.toggle('gold-btn--active', state.openPanel === 'chapterPanel');
    }
    if (ui.btnResults) {
      ui.btnResults.setAttribute('aria-expanded', state.openPanel === 'resultsPanel' ? 'true' : 'false');
      ui.btnResults.classList.toggle('gold-btn--active', state.openPanel === 'resultsPanel');
    }
    if (ui.pauseBanner) {
      ui.pauseBanner.hidden = !(state.phase === 'paused' && !state.openPanel);
    }
  }

  function renderChapterPanel() {
    if (!ui.chapterGrid) return;
    ui.chapterGrid.innerHTML = '';

    CHAPTERS.forEach((chapter, index) => {
      const unlocked = chapter.id <= state.records.unlockedChapter;
      const rec = state.records.chapters[chapter.id] || {};
      const stars = Math.max(0, Math.min(3, Number(rec.bestStars) || 0));
      const starText = '★'.repeat(stars) + '☆'.repeat(3 - stars);

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'chapter-card';
      if (index === state.selectedChapterIndex) {
        card.classList.add('chapter-card--active');
      }
      card.disabled = !unlocked;

      card.innerHTML =
        `<div class="chapter-card__num"><span>Chapter ${chapter.id}</span><span>${unlocked ? starText : 'Locked'}</span></div>` +
        `<div class="chapter-card__title">${chapter.title}</div>` +
        `<p class="chapter-card__meta">${chapter.summary} · Par ${chapter.parSeconds}s</p>`;

      card.addEventListener('click', () => {
        if (!unlocked) return;
        selectChapter(index, true);
      });

      ui.chapterGrid.appendChild(card);
    });
  }

  function renderResultsPanel() {
    if (!ui.resultsSummary || !ui.resultsList) return;

    let totalStars = 0;
    let totalPoints = 0;
    let completedCount = 0;
    CHAPTERS.forEach((ch) => {
      const rec = state.records.chapters[ch.id];
      if (rec && rec.completed) {
        completedCount += 1;
        totalStars += Number(rec.bestStars) || 0;
        totalPoints += Number(rec.bestScore) || 0;
      }
    });

    const activeChapter = CHAPTERS[state.selectedChapterIndex];
    ui.resultsSummary.innerHTML =
      `<div class="metric-box"><span class="metric-box__label">Cleared</span><span class="metric-box__value">${completedCount} / ${CHAPTERS.length}</span></div>` +
      `<div class="metric-box"><span class="metric-box__label">Stars</span><span class="metric-box__value">${totalStars} / ${CHAPTERS.length * 3}</span></div>` +
      `<div class="metric-box"><span class="metric-box__label">Points</span><span class="metric-box__value">${totalPoints}</span></div>` +
      `<div class="metric-box"><span class="metric-box__label">Par Target</span><span class="metric-box__value">${activeChapter.parSeconds}s</span></div>`;

    ui.resultsList.innerHTML = '';
    CHAPTERS.forEach((ch) => {
      const rec = state.records.chapters[ch.id] || {};
      const unlocked = ch.id <= state.records.unlockedChapter;
      const stars = Math.max(0, Math.min(3, Number(rec.bestStars) || 0));
      const score = Number(rec.bestScore) || 0;
      const row = document.createElement('div');
      row.className = 'result-row';
      row.innerHTML =
        `<span class="result-row__title">${ch.id}. ${ch.title}</span>` +
        `<span>${unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : 'Locked'}</span>` +
        `<span>${rec.completed ? score + ' pts' : '—'}</span>` +
        `<span class="result-row__par">Par ${ch.parSeconds}s</span>`;
      ui.resultsList.appendChild(row);
    });
  }

  function closePanels() {
    state.openPanel = null;
    if (ui.chapterPanel) ui.chapterPanel.hidden = true;
    if (ui.resultsPanel) ui.resultsPanel.hidden = true;
    updateStatusUI();
  }

  function togglePanel(panelId) {
    const opening = state.openPanel !== panelId;
    closePanels();
    if (opening) {
      state.openPanel = panelId;
      if (panelId === 'chapterPanel') {
        renderChapterPanel();
        if (ui.chapterPanel) ui.chapterPanel.hidden = false;
      } else if (panelId === 'resultsPanel') {
        renderResultsPanel();
        if (ui.resultsPanel) ui.resultsPanel.hidden = false;
      }
      playTone(opening ? 520 : 380, 0.07, 'triangle', 0.04);
    }
    updateStatusUI();
  }

  function startOrResume() {
    closePanels();
    state.phase = 'active';
    playTone(587.33, 0.1, 'triangle', 0.05);
    updateStatusUI();
  }

  function restartChapter() {
    closePanels();
    state.runTime = 0;
    state.phase = 'active';
    playTone(440, 0.09, 'triangle', 0.045);
    updateStatusUI();
  }

  function togglePause() {
    if (state.openPanel) {
      closePanels();
      playTone(340, 0.06, 'sine', 0.03);
      return;
    }
    if (state.phase === 'ready') {
      return;
    }
    state.phase = state.phase === 'paused' ? 'active' : 'paused';
    playTone(state.phase === 'paused' ? 320 : 520, 0.08, 'sine', 0.04);
    updateStatusUI();
  }

  function toggleSound() {
    state.soundEnabled = !state.soundEnabled;
    safeWriteStorage(SOUND_STORAGE_KEY, state.soundEnabled ? 'on' : 'off');
    applySoundUI();
    if (state.soundEnabled) {
      playTone(660, 0.08, 'triangle', 0.045);
    }
  }

  function toggleTheme() {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    playTone(state.theme === 'light' ? 698.46 : 392.0, 0.07, 'sine', 0.035);
  }

  function selectChapter(index, enterDirectly) {
    if (index < 0 || index >= CHAPTERS.length) return;
    if (CHAPTERS[index].id > state.records.unlockedChapter) return;
    state.selectedChapterIndex = index;
    state.runTime = 0;
    if (enterDirectly) {
      closePanels();
      state.phase = 'active';
      playTone(659.25, 0.11, 'triangle', 0.05);
    }
    updateStatusUI();
  }

  // Wire button click handlers
  if (ui.btnStart) ui.btnStart.addEventListener('click', startOrResume);
  if (ui.btnRestart) ui.btnRestart.addEventListener('click', restartChapter);
  if (ui.btnPause) ui.btnPause.addEventListener('click', togglePause);
  if (ui.btnChapter) ui.btnChapter.addEventListener('click', () => togglePanel('chapterPanel'));
  if (ui.btnSound) ui.btnSound.addEventListener('click', toggleSound);
  if (ui.btnResults) ui.btnResults.addEventListener('click', () => togglePanel('resultsPanel'));
  if (ui.btnTheme) ui.btnTheme.addEventListener('click', toggleTheme);
  if (ui.resultsRetryBtn) ui.resultsRetryBtn.addEventListener('click', restartChapter);
  if (ui.resultsNextBtn) ui.resultsNextBtn.addEventListener('click', startOrResume);

  const closeButtons = document.querySelectorAll ? document.querySelectorAll('[data-close-panel]') : [];
  closeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      closePanels();
      playTone(340, 0.06, 'sine', 0.03);
    });
  });

  // Keyboard shortcuts: Enter (Start), R (Restart), Esc (Pause), T (Chapter), M (Sound)
  window.addEventListener('keydown', (event) => {
    const tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    const key = event.key.toLowerCase();

    if (event.key === 'Enter' && tag !== 'button') {
      event.preventDefault();
      startOrResume();
    } else if (key === 'r') {
      event.preventDefault();
      restartChapter();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      togglePause();
    } else if (key === 't') {
      event.preventDefault();
      togglePanel('chapterPanel');
    } else if (key === 'm') {
      event.preventDefault();
      toggleSound();
    }
  });

  /* ----------------------- Canvas Rendering ----------------------- */

  function drawSky(t, pal) {
    const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    sky.addColorStop(0.0, pal.skyTop);
    sky.addColorStop(0.28, pal.skyMidA);
    sky.addColorStop(0.56, pal.skyMidB);
    sky.addColorStop(0.78, pal.skyLow);
    sky.addColorStop(1.0, pal.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle moving sun arc.
    const arcPhase = state.phase === 'active' ? (state.runTime * 0.06) : (t * 0.04);
    const sunX = CANVAS_WIDTH * 0.5 + Math.sin(arcPhase) * 210;
    const sunY = 216 + Math.abs(Math.sin(arcPhase)) * 42;
    const pulse = 1 + Math.sin(t * 1.1) * 0.03;

    const outerGlow = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 275 * pulse);
    outerGlow.addColorStop(0.0, 'rgba(255, 246, 200, 0.88)');
    outerGlow.addColorStop(0.22, 'rgba(255, 212, 120, 0.44)');
    outerGlow.addColorStop(0.58, 'rgba(229, 145, 58, 0.14)');
    outerGlow.addColorStop(1.0, 'rgba(229, 145, 58, 0)');
    ctx.fillStyle = outerGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 275 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Sun disc (with eclipse hint when Chapter 5 is selected).
    const chapter = CHAPTERS[state.selectedChapterIndex];
    const disc = ctx.createRadialGradient(sunX, sunY - 12, 8, sunX, sunY, 64);
    disc.addColorStop(0.0, '#fffce8');
    disc.addColorStop(0.72, '#ffe18b');
    disc.addColorStop(1.0, '#f3ad4a');
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 64, 0, Math.PI * 2);
    ctx.fill();

    if (chapter.eclipse) {
      ctx.save();
      ctx.fillStyle = state.theme === 'dark' ? 'rgba(22, 14, 24, 0.72)' : 'rgba(72, 44, 28, 0.56)';
      ctx.beginPath();
      ctx.arc(sunX + 18, sunY - 6, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Subtle sunbeam rays radiating from the disc.
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(t * 0.04);
    ctx.strokeStyle = 'rgba(255, 239, 184, 0.15)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 82, Math.sin(angle) * 82);
      ctx.lineTo(Math.cos(angle) * 145, Math.sin(angle) * 145);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawDunes(pal) {
    ctx.fillStyle = pal.duneFar;
    ctx.beginPath();
    ctx.moveTo(0, 500);
    ctx.quadraticCurveTo(220, 445, 480, 492);
    ctx.quadraticCurveTo(790, 540, 1020, 466);
    ctx.quadraticCurveTo(1160, 428, CANVAS_WIDTH, 474);
    ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.lineTo(0, CANVAS_HEIGHT);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.duneMid;
    ctx.beginPath();
    ctx.moveTo(0, 558);
    ctx.quadraticCurveTo(310, 505, 640, 560);
    ctx.quadraticCurveTo(960, 610, CANVAS_WIDTH, 536);
    ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.lineTo(0, CANVAS_HEIGHT);
    ctx.closePath();
    ctx.fill();

    const floor = ctx.createLinearGradient(0, 588, 0, CANVAS_HEIGHT);
    floor.addColorStop(0, pal.floorTop);
    floor.addColorStop(1, pal.floorBottom);
    ctx.fillStyle = floor;
    ctx.fillRect(0, 588, CANVAS_WIDTH, CANVAS_HEIGHT - 588);

    ctx.strokeStyle = pal.seam;
    ctx.lineWidth = 1.5;
    for (let x = 80; x < CANVAS_WIDTH; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 588);
      ctx.lineTo(x + (x - CANVAS_WIDTH * 0.5) * 0.16, CANVAS_HEIGHT);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, 588);
    ctx.lineTo(CANVAS_WIDTH, 588);
    ctx.stroke();
  }

  function drawTempleSilhouette(pal) {
    const drawPylon = (x, mirrorDir) => {
      ctx.fillStyle = pal.pylon;
      ctx.beginPath();
      ctx.moveTo(x, 588);
      ctx.lineTo(x + 28 * mirrorDir, 330);
      ctx.lineTo(x + 150 * mirrorDir, 330);
      ctx.lineTo(x + 178 * mirrorDir, 588);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.pylonCornice;
      ctx.fillRect(mirrorDir > 0 ? x + 18 : x - 160, 314, 142, 18);

      ctx.fillStyle = pal.pylonNiche;
      ctx.fillRect(mirrorDir > 0 ? x + 68 : x - 110, 388, 42, 200);
    };

    drawPylon(22, 1);
    drawPylon(CANVAS_WIDTH - 22, -1);

    const pillarXs = [292, 948];
    for (const px of pillarXs) {
      ctx.fillStyle = pal.pillar;
      ctx.fillRect(px, 444, 40, 144);
      ctx.fillStyle = pal.pillarCap;
      ctx.fillRect(px - 6, 434, 52, 12);
      ctx.fillRect(px - 8, 578, 56, 10);
    }

    // Center sunwell shrine pedestal.
    ctx.fillStyle = pal.pylon;
    ctx.fillRect(540, 560, 200, 28);
    ctx.fillStyle = pal.pylonCornice;
    ctx.fillRect(566, 540, 148, 20);

    ctx.save();
    ctx.strokeStyle = pal.ring;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(640, 588, 122, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawTitleOverlay(pal) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const centerX = CANVAS_WIDTH * 0.5;
    const titleY = 398;

    ctx.strokeStyle = pal.rule;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(centerX - 255, titleY - 56);
    ctx.lineTo(centerX - 28, titleY - 56);
    ctx.moveTo(centerX + 28, titleY - 56);
    ctx.lineTo(centerX + 255, titleY - 56);
    ctx.stroke();

    ctx.fillStyle = '#ffe59c';
    ctx.beginPath();
    ctx.moveTo(centerX, titleY - 67);
    ctx.lineTo(centerX + 11, titleY - 56);
    ctx.lineTo(centerX, titleY - 45);
    ctx.lineTo(centerX - 11, titleY - 56);
    ctx.closePath();
    ctx.fill();

    ctx.font = 'bold 62px "Cinzel", "Palatino Linotype", Georgia, serif';
    ctx.fillStyle = pal.titleShadow;
    ctx.fillText(GAME_TITLE, centerX + 3, titleY + 4);

    const titleGrad = ctx.createLinearGradient(0, titleY - 30, 0, titleY + 30);
    titleGrad.addColorStop(0.0, pal.titleTop);
    titleGrad.addColorStop(0.55, pal.titleMid);
    titleGrad.addColorStop(1.0, pal.titleLow);
    ctx.fillStyle = titleGrad;
    ctx.fillText(GAME_TITLE, centerX, titleY);

    ctx.strokeStyle = pal.rule;
    ctx.beginPath();
    ctx.moveTo(centerX - 220, titleY + 48);
    ctx.lineTo(centerX + 220, titleY + 48);
    ctx.stroke();

    ctx.font = '600 18px "Barlow", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = pal.subtitle;
    ctx.fillText(GAME_SUBTITLE, centerX, titleY + 80);

    ctx.font = '600 13px "Barlow", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = pal.rule;
    const chapter = CHAPTERS[state.selectedChapterIndex];
    ctx.fillText(
      `Press Enter or Click Start · Chapter ${chapter.id}: ${chapter.title}`,
      centerX,
      titleY + 114
    );

    ctx.restore();
  }

  function drawActiveStageMarkers(pal) {
    const chapter = CHAPTERS[state.selectedChapterIndex];
    const centerX = CANVAS_WIDTH * 0.5;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Placeholder mirror plinth indicators matching chapter mirror count.
    for (let i = 0; i < chapter.mirrors; i++) {
      const span = chapter.mirrors === 1 ? 0 : 420;
      const x = centerX - span / 2 + (span / Math.max(1, chapter.mirrors - 1)) * i;
      const y = 516;
      ctx.fillStyle = pal.pylonCornice;
      ctx.fillRect(x - 24, y + 18, 48, 72);
      ctx.strokeStyle = '#ffe6a3';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 28, y + 8);
      ctx.lineTo(x + 28, y - 8);
      ctx.stroke();

      ctx.font = '700 12px "Barlow", "Segoe UI", sans-serif';
      ctx.fillStyle = '#fff3cf';
      ctx.fillText(`M${i + 1}`, x, y + 48);
    }

    // Placeholder glyphstone outlines matching chapter glyph count.
    for (let g = 0; g < chapter.glyphs; g++) {
      const spread = 560;
      const gx = centerX - spread / 2 + (spread / Math.max(1, chapter.glyphs - 1)) * g;
      const gy = 344 + (g % 2 === 0 ? 0 : 34);
      ctx.strokeStyle = 'rgba(124, 230, 215, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(gx, gy, 24, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '700 11px "Barlow", "Segoe UI", sans-serif';
      ctx.fillStyle = 'rgba(220, 255, 248, 0.9)';
      ctx.fillText(`G${g + 1}`, gx, gy);
    }

    // Compact chapter header badge inside active canvas view.
    ctx.font = '700 16px "Cinzel", Georgia, serif';
    ctx.fillStyle = pal.subtitle;
    ctx.fillText(`CHAPTER ${chapter.id}: ${chapter.title.toUpperCase()}`, centerX, 58);

    ctx.font = '500 13px "Barlow", "Segoe UI", sans-serif';
    ctx.fillStyle = pal.rule;
    ctx.fillText(
      `Par ${chapter.parSeconds}s · Mirrors: ${chapter.mirrors} · Glyphs: ${chapter.glyphs}`,
      centerX,
      82
    );

    ctx.restore();
  }

  function drawCornerGlyphMarks(pal) {
    ctx.save();
    ctx.strokeStyle = pal.corner;
    ctx.lineWidth = 1.5;

    const pad = 20;
    const arm = 26;
    const corners = [
      [pad, pad, 1, 1],
      [CANVAS_WIDTH - pad, pad, -1, 1],
      [pad, CANVAS_HEIGHT - pad, 1, -1],
      [CANVAS_WIDTH - pad, CANVAS_HEIGHT - pad, -1, -1]
    ];

    for (const [x, y, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(x, y + dy * arm);
      ctx.lineTo(x, y);
      ctx.lineTo(x + dx * arm, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function render() {
    const pal = CANVAS_PALETTES[state.theme] || CANVAS_PALETTES.dark;
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    drawSky(state.elapsed, pal);
    drawDunes(pal);
    drawTempleSilhouette(pal);
    if (state.phase === 'ready') {
      drawTitleOverlay(pal);
    } else {
      drawActiveStageMarkers(pal);
    }
    drawCornerGlyphMarks(pal);
  }

  function tick(timestamp) {
    if (!state.lastFrameTime) {
      state.lastFrameTime = timestamp;
    }
    const dt = Math.min((timestamp - state.lastFrameTime) / 1000, 0.05);
    state.lastFrameTime = timestamp;
    state.elapsed += dt;
    if (state.phase === 'active' && !state.openPanel) {
      state.runTime += dt;
    }

    render();
    state.animationFrameId = window.requestAnimationFrame(tick);
  }

  // Apply initial theme, sound, and status state.
  applyTheme(state.theme);
  applySoundUI();
  updateStatusUI();

  // Read-only handle for verification and future debugging.
  window.GlyphHeliostat = Object.freeze({
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    stageTargetHeight: 780,
    title: 'Glyph Heliostat',
    subtitle: GAME_SUBTITLE,
    chapterCount: CHAPTERS.length,
    getPhase: () => state.phase,
    getTheme: () => state.theme,
    isSoundEnabled: () => state.soundEnabled,
    getSelectedChapter: () => state.selectedChapterIndex + 1,
    getOpenPanel: () => state.openPanel
  });

  render();
  state.animationFrameId = window.requestAnimationFrame(tick);
})();
