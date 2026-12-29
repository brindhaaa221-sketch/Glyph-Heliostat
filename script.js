(function () {
  'use strict';

  const CANVAS_WIDTH = 1280;
  const CANVAS_HEIGHT = 720;
  const FIXED_HZ = 60;
  const FIXED_DT = 1 / FIXED_HZ;
  const MAX_FRAME_DT = 0.1;
  const MAX_STEPS_PER_FRAME = 5;
  const MIRROR_PIVOT_HEIGHT = 78;
  const MIRROR_TOUCH_RADIUS = 68;
  const MIN_OUT_DEG = -172;
  const MAX_OUT_DEG = -8;
  const MIN_OUT_ANGLE = (MIN_OUT_DEG * Math.PI) / 180;
  const MAX_OUT_ANGLE = (MAX_OUT_DEG * Math.PI) / 180;
  const MIRROR_CENTER_DEG = -90;
  const MIRROR_SPREAD_DEG = 25;
  const KEY_STEP_FINE_DEG = 2;
  const KEY_STEP_COARSE_DEG = 6;
  const GLYPH_RADIUS = 36;
  const GLYPH_CHARGE_MAX = 100;
  const GLYPH_CHARGE_PER_BEAM = 20;
  const WIN_HOLD_SECONDS = 0.6;
  const RESET_CONFIRM_SECONDS = 3.5;

  const GAME_TITLE = 'GLYPH HELIOSTAT';
  const GAME_SUBTITLE = 'Catch the sun in your mission, wake glyph stones before the eclipse';
  const STORAGE_KEY = 'glyph_heliostat_records_v1';
  const THEME_STORAGE_KEY = 'glyph_heliostat_theme_v1';
  const SOUND_STORAGE_KEY = 'glyph_heliostat_sound_v1';

  const STATES = Object.freeze({
    MENU: 'MENU',
    PLAY: 'PLAY',
    RESULT: 'RESULT',
    LOSE: 'LOSE'
  });

  const CHARMS = Object.freeze({
    sunLock: Object.freeze({
      key: 'Q',
      name: 'Sun Lock',
      description: 'Auto-tracks nearest aimed sleeping glyph for 8s',
      duration: 8,
      cooldown: 0,
      maxUses: 1
    }),
    skyWard: Object.freeze({
      key: 'E',
      name: 'Sky Ward',
      description: 'Protects for 8s, prevents gusts, clears clouds',
      duration: 8,
      cooldown: 0,
      maxUses: 1
    })
  });

  // Single authoritative array containing all five chapters' config & layout data.
  const LEVELS = Object.freeze([
    Object.freeze({
      id: 1,
      title: 'First Light',
      dawnDuskPhase: 'Dawn',
      dawnDuskClass: 'dawn',
      weatherLabel: 'Clear Dawn Sky',
      summary: '2 mirrors, 2 stationary glyphs at dawn',
      duration: 60,
      parSeconds: 15,
      chargeRate: GLYPH_CHARGE_PER_BEAM,
      decayRate: 0,
      sunArc: Object.freeze({ startX: 250, endX: 1030, apexY: 122, horizonDrop: 58 }),
      wind: Object.freeze({ enabled: false, baseStrength: 0, gustStrength: 0, gustPeriod: 0 }),
      clouds: Object.freeze([]),
      eclipse: Object.freeze({ enabled: false, startFrac: 0.5, peakFrac: 0.7, endFrac: 0.9, minLight: 1 }),
      charms: Object.freeze([]),
      mirrors: Object.freeze([
        Object.freeze({ x: 345, y: 524, initialNormalDeg: -102 }),
        Object.freeze({ x: 935, y: 524, initialNormalDeg: -78 })
      ]),
      glyphs: Object.freeze([
        Object.freeze({ x: 198, y: 212, radius: GLYPH_RADIUS, ampX: 0, ampY: 0, speed: 0, phase: 0, symbol: 'sun' }),
        Object.freeze({ x: 1082, y: 212, radius: GLYPH_RADIUS, ampX: 0, ampY: 0, speed: 0, phase: 0, symbol: 'eye' })
      ])
    }),
    Object.freeze({
      id: 2,
      title: 'Wandering Glyphs',
      dawnDuskPhase: 'Morning',
      dawnDuskClass: 'morning',
      weatherLabel: 'Bright Morning Sun',
      summary: '2 mirrors, 3 horizontally moving glyphs · Sun Lock (Q)',
      duration: 60,
      parSeconds: 25,
      skyPreset: 'morning',
      chargeRate: GLYPH_CHARGE_PER_BEAM,
      decayRate: 0,
      sunArc: Object.freeze({ startX: 220, endX: 1060, apexY: 118, horizonDrop: 72 }),
      wind: Object.freeze({ enabled: false, baseStrength: 0, gustStrength: 0, gustPeriod: 0 }),
      clouds: Object.freeze([]),
      eclipse: Object.freeze({ enabled: false, startFrac: 0.5, peakFrac: 0.7, endFrac: 0.9, minLight: 1 }),
      charms: Object.freeze(['sunLock']),
      mirrors: Object.freeze([
        Object.freeze({ x: 380, y: 524, initialNormalDeg: -96 }),
        Object.freeze({ x: 900, y: 524, initialNormalDeg: -84 })
      ]),
      glyphs: Object.freeze([
        Object.freeze({ x: 265, y: 225, radius: GLYPH_RADIUS, ampX: 85, ampY: 0, speed: 0.78, phase: 0.0, symbol: 'ankh' }),
        Object.freeze({ x: 640, y: 255, radius: GLYPH_RADIUS, ampX: 110, ampY: 0, speed: 0.68, phase: 1.8, symbol: 'sun' }),
        Object.freeze({ x: 1015, y: 225, radius: GLYPH_RADIUS, ampX: 85, ampY: 0, speed: 0.74, phase: 3.4, symbol: 'lotus' })
      ])
    }),
    Object.freeze({
      id: 3,
      title: 'The Hungry Stones',
      dawnDuskPhase: 'Midday',
      dawnDuskClass: 'midday',
      weatherLabel: 'Dry Desert Heat (5.5/s drain)',
      summary: '3 mirrors · moving glyphs lose charge unlit',
      duration: 105,
      parSeconds: 65,
      chargeRate: GLYPH_CHARGE_PER_BEAM,
      decayRate: 5.5,
      sunArc: Object.freeze({ startX: 200, endX: 1080, apexY: 118, horizonDrop: 82 }),
      wind: Object.freeze({ enabled: false, baseStrength: 0, gustStrength: 0, gustPeriod: 0 }),
      clouds: Object.freeze([]),
      eclipse: Object.freeze({ enabled: false, startFrac: 0.5, peakFrac: 0.7, endFrac: 0.9, minLight: 1 }),
      charms: Object.freeze(['sunLock']),
      mirrors: Object.freeze([
        Object.freeze({ x: 310, y: 530, initialNormalDeg: -98 }),
        Object.freeze({ x: 640, y: 552, initialNormalDeg: -90 }),
        Object.freeze({ x: 970, y: 530, initialNormalDeg: -82 })
      ]),
      glyphs: Object.freeze([
        Object.freeze({ x: 285, y: 315, radius: GLYPH_RADIUS, ampX: 64, ampY: 22, speed: 0.85, phase: 0.0, symbol: 'sun' }),
        Object.freeze({ x: 640, y: 285, radius: GLYPH_RADIUS, ampX: 78, ampY: 18, speed: 0.92, phase: 1.5, symbol: 'diamond' }),
        Object.freeze({ x: 995, y: 315, radius: GLYPH_RADIUS, ampX: 64, ampY: 22, speed: 0.80, phase: 3.1, symbol: 'eye' })
      ])
    }),
    Object.freeze({
      id: 4,
      title: 'The Haboob',
      dawnDuskPhase: 'Dusk',
      dawnDuskClass: 'dusk',
      weatherLabel: 'Haboob Sandstorm Winds',
      summary: '3 mirrors, 4 moving glyphs, 4/s drain · Sky Ward (E)',
      duration: 70,
      parSeconds: 40,
      chargeRate: GLYPH_CHARGE_PER_BEAM,
      decayRate: 4,
      sunArc: Object.freeze({ startX: 190, endX: 1090, apexY: 120, horizonDrop: 92 }),
      wind: Object.freeze({
        enabled: true,
        firstGustAt: 6,
        minInterval: 6,
        maxInterval: 8,
        warnLead: 4,
        minDeflectDeg: 18,
        maxDeflectDeg: 28,
        gustDuration: 0.9,
        baseStrength: 0.09,
        gustStrength: 0.35,
        gustPeriod: 7
      }),
      clouds: Object.freeze([]),
      eclipse: Object.freeze({ enabled: false, startFrac: 0.5, peakFrac: 0.7, endFrac: 0.9, minLight: 1 }),
      charms: Object.freeze(['sunLock', 'skyWard']),
      mirrors: Object.freeze([
        Object.freeze({ x: 300, y: 524, initialNormalDeg: -95 }),
        Object.freeze({ x: 640, y: 540, initialNormalDeg: -90 }),
        Object.freeze({ x: 980, y: 524, initialNormalDeg: -85 })
      ]),
      glyphs: Object.freeze([
        Object.freeze({ x: 240, y: 230, radius: GLYPH_RADIUS, ampX: 52, ampY: 18, speed: 0.85, phase: 0.4, symbol: 'ankh' }),
        Object.freeze({ x: 505, y: 200, radius: GLYPH_RADIUS, ampX: 58, ampY: 16, speed: 0.94, phase: 1.8, symbol: 'sun' }),
        Object.freeze({ x: 775, y: 200, radius: GLYPH_RADIUS, ampX: 58, ampY: 16, speed: 0.90, phase: 3.1, symbol: 'diamond' }),
        Object.freeze({ x: 1040, y: 230, radius: GLYPH_RADIUS, ampX: 52, ampY: 18, speed: 0.82, phase: 4.4, symbol: 'lotus' })
      ])
    }),
    Object.freeze({
      id: 5,
      title: 'The Eclipse',
      dawnDuskPhase: 'Eclipse',
      dawnDuskClass: 'eclipse',
      weatherLabel: 'Double Gusts, Dark Clouds & Moon',
      summary: '3 mirrors, 4 wards, double gusts, clouds & dark moon',
      duration: 70,
      parSeconds: 50,
      skyPreset: 'eclipse',
      chargeRate: GLYPH_CHARGE_PER_BEAM,
      decayRate: 4.5,
      sunArc: Object.freeze({ startX: 180, endX: 1100, apexY: 116, horizonDrop: 98 }),
      wind: Object.freeze({
        enabled: true,
        firstGustAt: 4,
        minInterval: 4,
        maxInterval: 6,
        warnLead: 2.5,
        doubleGustChance: 0.35,
        minDeflectDeg: 18,
        maxDeflectDeg: 28,
        gustDuration: 0.85,
        baseStrength: 0.13,
        gustStrength: 0.38,
        gustPeriod: 6.2
      }),
      cloudSchedule: Object.freeze({
        enabled: true,
        firstAt: 8,
        minInterval: 8,
        maxInterval: 11,
        warnLead: 1.5,
        blockDuration: 2.6
      }),
      clouds: Object.freeze([
        Object.freeze({ x: 180, y: 220, rx: 108, ry: 34, speed: 46 }),
        Object.freeze({ x: 760, y: 258, rx: 120, ry: 36, speed: 34 })
      ]),
      eclipse: Object.freeze({ enabled: true, startFrac: 0.15, peakFrac: 0.50, endFrac: 0.85, minLight: 0.45 }),
      charms: Object.freeze(['sunLock', 'skyWard']),
      mirrors: Object.freeze([
        Object.freeze({ x: 300, y: 524, initialNormalDeg: -102 }),
        Object.freeze({ x: 640, y: 540, initialNormalDeg: -90 }),
        Object.freeze({ x: 980, y: 524, initialNormalDeg: -78 })
      ]),
      glyphs: Object.freeze([
        Object.freeze({ x: 240, y: 230, radius: GLYPH_RADIUS, ampX: 52, ampY: 18, speed: 0.92, phase: 0.1, symbol: 'sun' }),
        Object.freeze({ x: 505, y: 200, radius: GLYPH_RADIUS, ampX: 58, ampY: 16, speed: 1.02, phase: 1.7, symbol: 'eye' }),
        Object.freeze({ x: 775, y: 200, radius: GLYPH_RADIUS, ampX: 58, ampY: 16, speed: 0.96, phase: 3.1, symbol: 'diamond' }),
        Object.freeze({ x: 1040, y: 230, radius: GLYPH_RADIUS, ampX: 52, ampY: 18, speed: 0.88, phase: 4.5, symbol: 'ankh' })
      ])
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
      corner: 'rgba(246, 213, 152, 0.24)',
      hudBg: 'rgba(24, 14, 8, 0.72)',
      hudBorder: 'rgba(246, 213, 152, 0.34)',
      hudText: '#fdf1d6',
      hudMuted: '#d4b180'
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
      corner: 'rgba(255, 238, 188, 0.38)',
      hudBg: 'rgba(255, 247, 228, 0.84)',
      hudBorder: 'rgba(130, 82, 30, 0.42)',
      hudText: '#331f0c',
      hudMuted: '#69431f'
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
    const defaultRecords = { unlockedChapter: 1, chapters: {} };
    const raw = safeReadStorage(STORAGE_KEY, '');
    if (!raw) return defaultRecords;
    try {
      const parsed = JSON.parse(raw);
      return {
        unlockedChapter: Math.max(1, Math.min(LEVELS.length, Number(parsed.unlockedChapter) || 1)),
        chapters: parsed.chapters && typeof parsed.chapters === 'object' ? parsed.chapters : {}
      };
    } catch (_) {
      return defaultRecords;
    }
  }

  function saveRecords(records) {
    safeWriteStorage(STORAGE_KEY, JSON.stringify(records));
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function normalizeAngle(rad) {
    let a = rad;
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function normalizeVec(x, y) {
    const len = Math.hypot(x, y);
    if (len < 1e-6) return { x: 0, y: -1 };
    return { x: x / len, y: y / len };
  }

  function reflectDir(dx, dy, nx, ny) {
    let fx = nx;
    let fy = ny;
    let dot = dx * fx + dy * fy;
    // Double-sided heliostat mirror: always reflect forward toward the light side.
    if (dot > 0) {
      fx = -fx;
      fy = -fy;
      dot = -dot;
    }
    return normalizeVec(dx - 2 * dot * fx, dy - 2 * dot * fy);
  }

  function segmentIntersectsEllipse(x1, y1, x2, y2, cx, cy, rx, ry) {
    const samples = 14;
    for (let i = 1; i < samples; i++) {
      const t = i / samples;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      const nx = (px - cx) / rx;
      const ny = (py - cy) / ry;
      if (nx * nx + ny * ny <= 1) {
        return true;
      }
    }
    return false;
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
    stageStatus: document.getElementById('stageStatus'),
    statusText: document.getElementById('statusText'),
    srAnnouncer: document.getElementById('srAnnouncer'),
    chapterPanel: document.getElementById('chapterPanel'),
    chapterGrid: document.getElementById('chapterGrid'),
    chapterRecordsSummary: document.getElementById('chapterRecordsSummary'),
    btnResetRecords: document.getElementById('btnResetRecords'),
    resetRecordsLabel: document.getElementById('resetRecordsLabel'),
    resultsPanel: document.getElementById('resultsPanel'),
    resultsSummary: document.getElementById('resultsSummary'),
    resultsList: document.getElementById('resultsList'),
    resultsRetryBtn: document.getElementById('resultsRetryBtn'),
    resultsNextBtn: document.getElementById('resultsNextBtn'),
    pauseBanner: document.getElementById('pauseBanner'),
    outcomePanel: document.getElementById('outcomePanel'),
    outcomeTitle: document.getElementById('outcomeTitle'),
    outcomeBadge: document.getElementById('outcomeBadge'),
    outcomeStars: document.getElementById('outcomeStars'),
    outcomeSubtitle: document.getElementById('outcomeSubtitle'),
    outcomeMetrics: document.getElementById('outcomeMetrics'),
    outcomeReturnBtn: document.getElementById('outcomeReturnBtn'),
    outcomeChaptersBtn: document.getElementById('outcomeChaptersBtn'),
    outcomeRetryBtn: document.getElementById('outcomeRetryBtn'),
    outcomeNextBtn: document.getElementById('outcomeNextBtn')
  };

  function clampOutgoingAngle(rad) {
    const deg = (normalizeAngle(rad) * 180) / Math.PI;
    if (deg >= MIN_OUT_DEG && deg <= MAX_OUT_DEG) {
      return (deg * Math.PI) / 180;
    }
    if (deg < MIN_OUT_DEG || deg > 90) {
      return MIN_OUT_ANGLE;
    }
    return MAX_OUT_ANGLE;
  }

  function updateMirrorNormalFromOutAngle(mirror, sunX, sunY) {
    const sunVec = normalizeVec(sunX - mirror.x, sunY - mirror.y);
    const outVec = { x: Math.cos(mirror.outAngle), y: Math.sin(mirror.outAngle) };
    let bx = sunVec.x + outVec.x;
    let by = sunVec.y + outVec.y;
    if (Math.hypot(bx, by) < 0.01) {
      bx = -sunVec.y;
      by = sunVec.x;
    }
    const n = normalizeVec(bx, by);
    mirror.normalAngle = Math.atan2(n.y, n.x);
  }

  function buildRuntimeState(chapterIndex) {
    const level = LEVELS[clamp(chapterIndex, 0, LEVELS.length - 1)];
    const startSun = computeSunPosition(level, 0);
    const mirrorCount = level.mirrors.length;

    const mirrors = level.mirrors.map((m, idx) => {
      // Start symmetrically around -90° with a 25° spread.
      const startDeg = MIRROR_CENTER_DEG + (idx - (mirrorCount - 1) / 2) * MIRROR_SPREAD_DEG;
      const outAngle = clampOutgoingAngle((startDeg * Math.PI) / 180);
      const mirror = {
        index: idx,
        x: m.x,
        y: m.y,
        width: 68,
        outAngle,
        normalAngle: outAngle,
        lockedOutAngle: outAngle,
        cloudBlocked: false,
        sunIntensity: 1,
        reflectedDir: { x: Math.cos(outAngle), y: Math.sin(outAngle) },
        hitPoint: null,
        hitGlyphIndex: -1
      };
      updateMirrorNormalFromOutAngle(mirror, startSun.x, startSun.y);
      return mirror;
    });

    const glyphs = level.glyphs.map((g, idx) => ({
      index: idx,
      baseX: g.x,
      baseY: g.y,
      x: g.x,
      y: g.y,
      radius: g.radius,
      ampX: g.ampX,
      ampY: g.ampY,
      speed: g.speed,
      phase: g.phase,
      symbol: g.symbol,
      charge: 0, // 0..100
      awakened: false,
      wakeFlash: 0,
      lit: false,
      litBeams: 0,
      litIntensity: 0
    }));

    const clouds = level.clouds.map((c) => ({
      x: c.x,
      y: c.y,
      rx: c.rx,
      ry: c.ry,
      speed: c.speed
    }));

    const dust = [];
    if (level.wind.enabled) {
      for (let i = 0; i < 72; i++) {
        dust.push({
          x: (i * 97) % CANVAS_WIDTH,
          y: 70 + ((i * 53) % 580),
          len: 20 + (i % 6) * 10,
          size: 1.4 + (i % 3) * 0.9,
          speedMul: 0.8 + (i % 5) * 0.24,
          alpha: 0.20 + (i % 4) * 0.08
        });
      }
    }

    return {
      chapterIndex: level.id - 1,
      chapterId: level.id,
      duration: level.duration,
      parSeconds: level.parSeconds,
      timeElapsed: 0,
      timeLeft: level.duration,
      tickCount: 0,
      selectedMirrorIndex: 0,
      isAiming: false,
      aimTarget: null,
      sun: {
        x: startSun.x,
        y: startSun.y,
        progress: 0,
        eclipseFactor: 0,
        lightLevel: 1
      },
      wind: {
        current: 0,
        gustPhase: 0,
        nextGustAt: level.wind.enabled ? (level.wind.firstGustAt || 6) : Infinity,
        warnLead: level.wind.warnLead || 4,
        warningActive: false,
        warningRemaining: 0,
        gustTimer: 0,
        gustCount: 0,
        doubleGustCount: 0,
        isDoubleFollowup: false,
        shakeTimer: 0,
        hazeAlpha: 0,
        lastDeflectionDegs: []
      },
      cloudState: {
        enabled: Boolean(level.cloudSchedule && level.cloudSchedule.enabled),
        nextCloudAt: level.cloudSchedule && level.cloudSchedule.enabled ? level.cloudSchedule.firstAt : Infinity,
        warnLead: level.cloudSchedule ? level.cloudSchedule.warnLead : 1.5,
        blockDuration: level.cloudSchedule ? level.cloudSchedule.blockDuration : 2.6,
        warningActive: false,
        warningRemaining: 0,
        blockTimer: 0,
        eventCount: 0
      },
      charms: {
        sunLock: {
          available: level.charms.includes('sunLock'),
          active: false,
          used: false,
          usesLeft: level.charms.includes('sunLock') ? CHARMS.sunLock.maxUses : 0,
          remaining: 0,
          cooldown: 0,
          duration: CHARMS.sunLock.duration,
          cooldownMax: CHARMS.sunLock.cooldown,
          trackedMirrorIndex: -1,
          trackedGlyphIndex: -1
        },
        skyWard: {
          available: level.charms.includes('skyWard'),
          active: false,
          used: false,
          usesLeft: level.charms.includes('skyWard') ? CHARMS.skyWard.maxUses : 0,
          remaining: 0,
          cooldown: 0,
          duration: CHARMS.skyWard.duration,
          cooldownMax: CHARMS.skyWard.cooldown
        }
      },
      mirrors,
      glyphs,
      clouds,
      dust,
      ripples: [],
      sparks: [],
      hoverPoint: null,
      totalCharge: 0,
      awakenedCount: 0,
      allAwakenedHoldTime: 0,
      heartCharge: 0,
      score: 0,
      stars: 0,
      unusedCharms: 0,
      loseReason: '',
      loseDetail: '',
      isFinalVictory: false
    };
  }

  function computeSunPosition(level, progress) {
    const p = clamp(progress, 0, 1);
    return {
      x: 120 + 1040 * p,
      y: 340 - 250 * Math.sin(Math.PI * p)
    };
  }

  const savedTheme = safeReadStorage(THEME_STORAGE_KEY, 'dark');
  const savedSound = safeReadStorage(SOUND_STORAGE_KEY, 'on');
  const motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  const state = {
    mode: STATES.MENU, // MENU | PLAY | RESULT | LOSE
    paused: false,
    openPanel: null, // null | 'chapterPanel' | 'resultsPanel'
    selectedChapterIndex: 0,
    menuFocusIndex: 0,
    resetConfirmTimer: 0,
    runtime: buildRuntimeState(0),
    keysHeld: new Set(),
    menuElapsed: 0,
    lastFrameTime: 0,
    accumulator: 0,
    fixedStepsTotal: 0,
    animationFrameId: null,
    theme: savedTheme === 'light' ? 'light' : 'dark',
    soundEnabled: savedSound !== 'off',
    reducedMotion: Boolean(motionQuery && motionQuery.matches),
    records: loadRecords(),
    audioCtx: null,
    audioLog: [],
    storageKey: STORAGE_KEY
  };

  if (motionQuery && motionQuery.addEventListener) {
    motionQuery.addEventListener('change', (e) => {
      state.reducedMotion = Boolean(e.matches);
    });
  }

  function playTone(freq, duration = 0.08, type = 'sine', volume = 0.045, delaySec = 0) {
    if (!state.soundEnabled) return;
    state.audioLog.push({ freq, duration, type, delaySec });
    if (state.audioLog.length > 48) state.audioLog.shift();

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      if (!state.audioCtx) {
        state.audioCtx = new AudioCtx();
      }
      if (state.audioCtx.state === 'suspended') {
        state.audioCtx.resume().catch(() => {});
      }
      const startAt = state.audioCtx.currentTime + delaySec;
      const osc = state.audioCtx.createOscillator();
      const gain = state.audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startAt);
      gain.gain.setValueAtTime(volume, startAt);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
      osc.connect(gain);
      gain.connect(state.audioCtx.destination);
      osc.start(startAt);
      osc.stop(startAt + duration);
    } catch (_) {
      // Ignore audio errors in environments without audio hardware.
    }
  }

  function playSelectSound(index = 0) {
    playTone(440 + index * 45, 0.055, 'sine', 0.032);
  }

  function playWarningSound(kind = 'wind') {
    if (kind === 'cloud') {
      playTone(293.66, 0.12, 'triangle', 0.035, 0);
      playTone(261.63, 0.16, 'triangle', 0.032, 0.11);
    } else {
      playTone(220, 0.13, 'sawtooth', 0.025, 0);
      playTone(196, 0.16, 'sawtooth', 0.022, 0.12);
    }
  }

  function playCharmSound(kind = 'sunLock') {
    if (kind === 'skyWard') {
      playTone(523.25, 0.12, 'sine', 0.04, 0);
      playTone(659.25, 0.16, 'triangle', 0.04, 0.06);
      playTone(783.99, 0.22, 'sine', 0.038, 0.12);
    } else {
      playTone(587.33, 0.10, 'triangle', 0.04, 0);
      playTone(880, 0.18, 'triangle', 0.038, 0.06);
    }
  }

  function playWinFanfare(isFinal = false) {
    const notes = isFinal
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
      : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      playTone(f, 0.22, 'triangle', 0.048, idx * 0.075);
    });
  }

  function playLoseSound() {
    playTone(293.66, 0.16, 'triangle', 0.035, 0);
    playTone(220.0, 0.24, 'sawtooth', 0.03, 0.12);
  }

  function announce(message) {
    if (ui.srAnnouncer && message) {
      ui.srAnnouncer.textContent = message;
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

  function updateCanvasCursor(pt = null) {
    if (!canvas || !canvas.style) return;
    if (state.mode !== STATES.PLAY || state.paused || state.openPanel) {
      canvas.style.cursor = 'default';
      return;
    }
    if (state.runtime.isAiming) {
      canvas.style.cursor = 'grabbing';
      return;
    }
    const probe = pt || state.runtime.hoverPoint;
    if (probe && findMirrorNear(probe.x, probe.y, MIRROR_TOUCH_RADIUS) >= 0) {
      canvas.style.cursor = 'pointer';
    } else {
      canvas.style.cursor = 'crosshair';
    }
  }

  function updateStatusUI() {
    const level = LEVELS[state.selectedChapterIndex];
    let label = state.mode;
    if (state.mode === STATES.MENU) label = 'Ready';
    else if (state.mode === STATES.PLAY) label = state.paused ? 'Paused' : 'Playing';
    else if (state.mode === STATES.RESULT) label = state.runtime.isFinalVictory ? 'Sunwell Restored' : 'Complete';
    else if (state.mode === STATES.LOSE) label = 'Sunset';

    if (ui.stageStatus) {
      ui.stageStatus.hidden = state.mode === STATES.PLAY;
    }
    if (ui.statusText) {
      ui.statusText.textContent = `Chapter ${level.id}: ${level.title} · ${label}`;
    }

    const canStart = state.mode !== STATES.PLAY || state.paused || Boolean(state.openPanel);
    const canRestart = state.mode !== STATES.MENU;
    const canPause = state.mode === STATES.PLAY && !state.openPanel;

    if (ui.btnStart) {
      ui.btnStart.disabled = !canStart;
      ui.btnStart.setAttribute('aria-disabled', canStart ? 'false' : 'true');
    }
    if (ui.btnRestart) {
      ui.btnRestart.disabled = !canRestart;
      ui.btnRestart.setAttribute('aria-disabled', canRestart ? 'false' : 'true');
    }
    if (ui.btnPause) {
      ui.btnPause.disabled = !canPause;
      ui.btnPause.setAttribute('aria-disabled', canPause ? 'false' : 'true');
      ui.btnPause.setAttribute('aria-pressed', state.paused ? 'true' : 'false');
      ui.btnPause.classList.toggle('gold-btn--active', state.paused);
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
      ui.pauseBanner.hidden = !(state.mode === STATES.PLAY && state.paused && !state.openPanel);
    }
    if (ui.outcomePanel) {
      ui.outcomePanel.hidden = !(
        (state.mode === STATES.RESULT || state.mode === STATES.LOSE) &&
        !state.openPanel
      );
    }
    updateCanvasCursor();
  }

  function updateResetButtonUI() {
    if (!ui.btnResetRecords || !ui.resetRecordsLabel) return;
    if (state.resetConfirmTimer > 0) {
      ui.btnResetRecords.classList.add('gold-btn--armed');
      ui.resetRecordsLabel.textContent = `Confirm Reset (${state.resetConfirmTimer.toFixed(1)}s)`;
    } else {
      ui.btnResetRecords.classList.remove('gold-btn--armed');
      ui.resetRecordsLabel.textContent = 'Reset Records';
    }
  }

  function handleResetRecordsClick() {
    if (state.resetConfirmTimer <= 0) {
      state.resetConfirmTimer = RESET_CONFIRM_SECONDS;
      updateResetButtonUI();
      playTone(392, 0.08, 'triangle', 0.04);
      return false;
    }

    // Confirmed within 3.5s window: safely clear localStorage and reset to Chapter 1.
    state.resetConfirmTimer = 0;
    state.records = { unlockedChapter: 1, chapters: {} };
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (_) {
      saveRecords(state.records);
    }
    state.selectedChapterIndex = 0;
    state.menuFocusIndex = 0;
    updateResetButtonUI();
    renderChapterPanel();
    if (state.openPanel === 'resultsPanel') {
      renderResultsPanel();
    }
    updateStatusUI();
    announce('All saved chapter records reset. Chapter 1 ready.');
    playTone(293.66, 0.14, 'sine', 0.045);
    return true;
  }

  function renderChapterPanel() {
    if (!ui.chapterGrid) return;
    ui.chapterGrid.innerHTML = '';

    const maxUnlockedIdx = clamp(state.records.unlockedChapter - 1, 0, LEVELS.length - 1);
    state.menuFocusIndex = clamp(state.menuFocusIndex, 0, maxUnlockedIdx);

    let totalStars = 0;
    let totalScore = 0;
    let clearedCount = 0;

    LEVELS.forEach((level, index) => {
      const unlocked = level.id <= state.records.unlockedChapter;
      const rec = state.records.chapters[level.id] || {};
      const stars = clamp(Number(rec.bestStars) || 0, 0, 3);
      const starText = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      if (rec.completed) {
        clearedCount += 1;
        totalStars += stars;
        totalScore += Number(rec.bestScore) || 0;
      }

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `chapter-card chapter-card--${level.dawnDuskClass || 'dawn'}`;
      if (index === state.selectedChapterIndex) {
        card.classList.add('chapter-card--active');
      }
      if (index === state.menuFocusIndex && unlocked) {
        card.classList.add('chapter-card--focused');
      }
      card.setAttribute('role', 'option');
      card.setAttribute('aria-selected', index === state.menuFocusIndex ? 'true' : 'false');
      card.disabled = !unlocked;

      const recordText = rec.completed
        ? `Best: ${Number(rec.bestScore) || 0} pts · ${Number(rec.bestTime).toFixed(1)}s`
        : (unlocked ? `Par ${level.parSeconds}s · Unplayed` : `Clear Ch ${level.id - 1} to unlock`);

      card.innerHTML =
        `<div class="chapter-card__num"><span>Chapter ${level.id}</span><span>${unlocked ? starText : 'Locked'}</span></div>` +
        `<span class="chapter-card__phase">${level.dawnDuskPhase || 'Dawn'}</span>` +
        `<div class="chapter-card__title">${level.title}</div>` +
        `<p class="chapter-card__weather">${level.weatherLabel || level.summary}</p>` +
        `<p class="chapter-card__stats">${level.mirrors.length} Mirrors · ${level.glyphs.length} Glyphs</p>` +
        `<div class="chapter-card__record">${recordText}</div>`;

      card.addEventListener('click', () => {
        if (!unlocked) return;
        state.menuFocusIndex = index;
        loadChapter(index, STATES.PLAY);
      });

      ui.chapterGrid.appendChild(card);
    });

    if (ui.chapterRecordsSummary) {
      ui.chapterRecordsSummary.textContent =
        `Records: ${clearedCount}/${LEVELS.length} Cleared · ${totalStars}/${LEVELS.length * 3} ★ · ${totalScore} pts`;
    }
    updateResetButtonUI();
  }

  function renderResultsPanel() {
    if (!ui.resultsSummary || !ui.resultsList) return;

    let totalStars = 0;
    let totalPoints = 0;
    let completedCount = 0;
    LEVELS.forEach((lvl) => {
      const rec = state.records.chapters[lvl.id];
      if (rec && rec.completed) {
        completedCount += 1;
        totalStars += Number(rec.bestStars) || 0;
        totalPoints += Number(rec.bestScore) || 0;
      }
    });

    const activeLevel = LEVELS[state.selectedChapterIndex];
    ui.resultsSummary.innerHTML =
      `<div class="metric-box"><span class="metric-box__label">Cleared</span><span class="metric-box__value">${completedCount} / ${LEVELS.length}</span></div>` +
      `<div class="metric-box"><span class="metric-box__label">Stars</span><span class="metric-box__value">${totalStars} / ${LEVELS.length * 3}</span></div>` +
      `<div class="metric-box"><span class="metric-box__label">Points</span><span class="metric-box__value">${totalPoints}</span></div>` +
      `<div class="metric-box"><span class="metric-box__label">Par Target</span><span class="metric-box__value">${activeLevel.parSeconds}s</span></div>`;

    ui.resultsList.innerHTML = '';
    LEVELS.forEach((lvl) => {
      const rec = state.records.chapters[lvl.id] || {};
      const unlocked = lvl.id <= state.records.unlockedChapter;
      const stars = clamp(Number(rec.bestStars) || 0, 0, 3);
      const score = Number(rec.bestScore) || 0;
      const row = document.createElement('div');
      row.className = 'result-row';
      row.innerHTML =
        `<span class="result-row__title">${lvl.id}. ${lvl.title}</span>` +
        `<span>${unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : 'Locked'}</span>` +
        `<span>${rec.completed ? score + ' pts' : '—'}</span>` +
        `<span class="result-row__par">Par ${lvl.parSeconds}s</span>`;
      ui.resultsList.appendChild(row);
    });
  }

  function renderOutcomeOverlay() {
    if (!ui.outcomeTitle || !ui.outcomeBadge || !ui.outcomeStars || !ui.outcomeSubtitle || !ui.outcomeMetrics) {
      return;
    }

    const rt = state.runtime;
    const level = LEVELS[rt.chapterIndex];
    const isWin = state.mode === STATES.RESULT;

    if (isWin) {
      let totalStars = 0;
      let totalPoints = 0;
      let clearedCount = 0;
      LEVELS.forEach((lvl) => {
        const rec = state.records.chapters[lvl.id];
        if (rec && rec.completed) {
          clearedCount += 1;
          totalStars += Number(rec.bestStars) || 0;
          totalPoints += Number(rec.bestScore) || 0;
        }
      });

      ui.outcomeTitle.textContent = rt.isFinalVictory
        ? 'Heart Crystal & Sunwell Restored'
        : `Chapter ${level.id} Complete`;
      ui.outcomeBadge.textContent = rt.isFinalVictory ? 'FINAL RESULT' : 'RESULT';
      ui.outcomeBadge.classList.remove('outcome-badge--lose');
      ui.outcomeStars.textContent = '★'.repeat(rt.stars) + '☆'.repeat(3 - rt.stars);
      ui.outcomeSubtitle.textContent = rt.isFinalVictory
        ? `All ${clearedCount}/${LEVELS.length} temples restored · ${totalStars}/${LEVELS.length * 3} ★ · ${totalPoints} Campaign Points.`
        : `${level.title} awakened in ${rt.timeElapsed.toFixed(1)}s (Par ${level.parSeconds}s).`;
      ui.outcomeMetrics.innerHTML = rt.isFinalVictory
        ? `<div class="metric-box"><span class="metric-box__label">Ch 5 Score</span><span class="metric-box__value">${rt.score}</span></div>` +
          `<div class="metric-box"><span class="metric-box__label">Ch 5 Time</span><span class="metric-box__value">${rt.timeElapsed.toFixed(1)}s</span></div>` +
          `<div class="metric-box"><span class="metric-box__label">Total Stars</span><span class="metric-box__value">${totalStars} / ${LEVELS.length * 3}</span></div>` +
          `<div class="metric-box"><span class="metric-box__label">Campaign Pts</span><span class="metric-box__value">${totalPoints}</span></div>`
        : `<div class="metric-box"><span class="metric-box__label">Score</span><span class="metric-box__value">${rt.score}</span></div>` +
          `<div class="metric-box"><span class="metric-box__label">Time</span><span class="metric-box__value">${rt.timeElapsed.toFixed(1)}s</span></div>` +
          `<div class="metric-box"><span class="metric-box__label">Par</span><span class="metric-box__value">${level.parSeconds}s</span></div>` +
          `<div class="metric-box"><span class="metric-box__label">Unused Charms</span><span class="metric-box__value">${rt.unusedCharms}</span></div>`;
      if (ui.outcomeReturnBtn) {
        ui.outcomeReturnBtn.innerHTML = `<span class="btn-label">${rt.isFinalVictory ? 'Menu' : 'Return'}</span>`;
      }
      if (ui.outcomeRetryBtn) {
        ui.outcomeRetryBtn.innerHTML = `<span class="btn-label">${rt.isFinalVictory ? 'Replay Ch 5' : 'Retry'}</span><kbd>R</kbd>`;
      }
      if (ui.outcomeNextBtn) {
        const nextLabel = rt.chapterIndex < LEVELS.length - 1 ? 'Next' : 'Replay All';
        ui.outcomeNextBtn.innerHTML = `<span class="btn-label">${nextLabel}</span><kbd>Enter</kbd>`;
      }
    } else {
      const reason = rt.loseReason || (level.eclipse.enabled ? 'Eclipse' : 'Sunset');
      ui.outcomeTitle.textContent = reason === 'Eclipse'
        ? 'Lost to the Eclipse'
        : 'Lost at Sunset';
      ui.outcomeBadge.textContent = `LOSE · ${reason.toUpperCase()}`;
      ui.outcomeBadge.classList.add('outcome-badge--lose');
      ui.outcomeStars.textContent = '☆☆☆';
      ui.outcomeSubtitle.textContent = rt.loseDetail ||
        `${rt.awakenedCount} of ${rt.glyphs.length} glyphstones awakened in ${level.title}.`;
      ui.outcomeMetrics.innerHTML =
        `<div class="metric-box"><span class="metric-box__label">Reason</span><span class="metric-box__value">${reason}</span></div>` +
        `<div class="metric-box"><span class="metric-box__label">Charge</span><span class="metric-box__value">${Math.round(rt.totalCharge * 100)}%</span></div>` +
        `<div class="metric-box"><span class="metric-box__label">Awakened</span><span class="metric-box__value">${rt.awakenedCount} / ${rt.glyphs.length}</span></div>` +
        `<div class="metric-box"><span class="metric-box__label">Time Left</span><span class="metric-box__value">0.0s</span></div>`;
      if (ui.outcomeNextBtn) {
        ui.outcomeNextBtn.innerHTML = `<span class="btn-label">Retry</span><kbd>Enter</kbd>`;
      }
    }
  }

  function closePanels() {
    state.openPanel = null;
    state.resetConfirmTimer = 0;
    updateResetButtonUI();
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
        state.menuFocusIndex = state.selectedChapterIndex;
        renderChapterPanel();
        if (ui.chapterPanel) ui.chapterPanel.hidden = false;
        announce('Sunset Chapter Menu opened.');
      } else if (panelId === 'resultsPanel') {
        renderResultsPanel();
        if (ui.resultsPanel) ui.resultsPanel.hidden = false;
        announce('Temple Records & Results opened.');
      }
      playTone(520, 0.07, 'triangle', 0.04);
    }
    updateStatusUI();
  }

  function loadChapter(chapterIndex, nextMode = STATES.PLAY) {
    const safeIdx = clamp(chapterIndex, 0, LEVELS.length - 1);
    const level = LEVELS[safeIdx];
    if (level.id > state.records.unlockedChapter && nextMode === STATES.PLAY) {
      return false;
    }
    state.selectedChapterIndex = safeIdx;
    state.runtime = buildRuntimeState(safeIdx);
    state.mode = nextMode;
    state.paused = false;
    state.accumulator = 0;
    state.keysHeld.clear();
    closePanels();

    if (nextMode === STATES.PLAY) {
      // Run one optics pass and render immediately so gameplay HUD & beams appear at once.
      updateBeamsAndOptics(LEVELS[safeIdx], state.runtime);
      playTone(587.33, 0.1, 'triangle', 0.05);
      announce(`Chapter ${level.id}: ${level.title} started. ${level.mirrors.length} mirrors, ${level.glyphs.length} glyphstones.`);
    }
    updateStatusUI();
    render();
    return true;
  }

  function enterResultState() {
    const rt = state.runtime;
    const level = LEVELS[rt.chapterIndex];

    const stars = rt.timeElapsed <= level.parSeconds
      ? 3
      : rt.timeElapsed <= 1.6 * level.parSeconds
        ? 2
        : 1;
    const unusedCharms = level.charms.reduce(
      (count, key) => count + (rt.charms[key] && !rt.charms[key].used ? 1 : 0),
      0
    );
    const score = Math.max(100, Math.round(1000 + 200 * unusedCharms + 10 * rt.timeLeft));

    rt.stars = stars;
    rt.unusedCharms = unusedCharms;
    rt.score = score;
    rt.isFinalVictory = level.id === LEVELS.length;

    const prev = state.records.chapters[level.id] || {};
    state.records.chapters[level.id] = {
      completed: true,
      bestStars: Math.max(Number(prev.bestStars) || 0, stars),
      bestScore: Math.max(Number(prev.bestScore) || 0, score),
      bestTime: prev.bestTime ? Math.min(Number(prev.bestTime), rt.timeElapsed) : rt.timeElapsed
    };
    if (level.id < LEVELS.length) {
      state.records.unlockedChapter = Math.max(state.records.unlockedChapter, level.id + 1);
    }
    saveRecords(state.records);

    state.mode = STATES.RESULT;
    state.paused = false;
    state.keysHeld.clear();
    closePanels();
    renderOutcomeOverlay();
    playWinFanfare(rt.isFinalVictory);
    announce(`Chapter ${level.id} complete! ${stars} stars, score ${score}.`);
    updateStatusUI();
  }

  function enterLoseState(reason, detail) {
    const level = LEVELS[state.runtime.chapterIndex];
    const resolvedReason = reason || (level.eclipse.enabled ? 'Eclipse' : 'Sunset');
    const resolvedDetail = detail || (
      resolvedReason === 'Eclipse'
        ? `The eclipse darkened ${level.title} (${state.runtime.awakenedCount}/${state.runtime.glyphs.length} glyphstones awakened).`
        : `The sun set on ${level.title} before all glyphstones awakened (${state.runtime.awakenedCount}/${state.runtime.glyphs.length} awakened).`
    );
    state.runtime.timeLeft = 0;
    state.runtime.loseReason = resolvedReason;
    state.runtime.loseDetail = resolvedDetail;
    state.mode = STATES.LOSE;
    state.paused = false;
    state.keysHeld.clear();
    closePanels();
    renderOutcomeOverlay();
    playLoseSound();
    announce(`Lost at ${resolvedReason}. ${resolvedDetail}`);
    updateStatusUI();
  }

  function startOrAdvance() {
    if (state.openPanel) {
      closePanels();
    }
    if (state.mode === STATES.MENU) {
      loadChapter(state.selectedChapterIndex, STATES.PLAY);
    } else if (state.mode === STATES.PLAY) {
      if (state.paused) {
        state.paused = false;
        playTone(520, 0.08, 'sine', 0.04);
        updateStatusUI();
      }
    } else if (state.mode === STATES.RESULT) {
      const nextIdx = state.selectedChapterIndex < LEVELS.length - 1 ? state.selectedChapterIndex + 1 : 0;
      loadChapter(nextIdx, STATES.PLAY);
    } else if (state.mode === STATES.LOSE) {
      loadChapter(state.selectedChapterIndex, STATES.PLAY);
    }
  }

  function restartChapter() {
    loadChapter(state.selectedChapterIndex, STATES.PLAY);
  }

  function returnToMenu() {
    closePanels();
    state.mode = STATES.MENU;
    state.paused = false;
    state.keysHeld.clear();
    playTone(392, 0.08, 'sine', 0.035);
    updateStatusUI();
  }

  function togglePause(reason = '') {
    if (state.openPanel) {
      closePanels();
      playTone(340, 0.06, 'sine', 0.03);
      announce('Panel closed.');
      return;
    }
    if (state.mode !== STATES.PLAY) {
      return;
    }
    state.paused = !state.paused;
    playTone(state.paused ? 320 : 520, 0.08, 'sine', 0.04);
    announce(state.paused ? (reason || 'Game paused.') : 'Game resumed.');
    updateStatusUI();
  }

  function pauseForHiddenTab() {
    if (state.mode === STATES.PLAY && !state.paused) {
      state.paused = true;
      state.keysHeld.clear();
      announce('Game paused automatically because tab is hidden.');
      updateStatusUI();
    }
  }

  function toggleSound() {
    state.soundEnabled = !state.soundEnabled;
    safeWriteStorage(SOUND_STORAGE_KEY, state.soundEnabled ? 'on' : 'off');
    applySoundUI();
    announce(state.soundEnabled ? 'Sound unmuted.' : 'Sound muted.');
    if (state.soundEnabled) {
      playTone(660, 0.08, 'triangle', 0.045);
    }
  }

  function toggleTheme() {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    announce(`Switched to ${state.theme} theme.`);
    playTone(state.theme === 'light' ? 698.46 : 392.0, 0.07, 'sine', 0.035);
  }

  function spawnRipple(x, y, color = 'gold', maxRadius = 68) {
    const rt = state.runtime;
    if (!rt.ripples) return;
    rt.ripples.push({
      x,
      y,
      radius: 10,
      maxRadius,
      life: 0,
      duration: 0.55,
      color
    });
    if (rt.ripples.length > 22) {
      rt.ripples.shift();
    }
  }

  function spawnSpark(x, y, vx, vy, color, size, duration) {
    const rt = state.runtime;
    if (!rt.sparks) return;
    rt.sparks.push({ x, y, vx, vy, color, size, life: 0, duration });
    if (rt.sparks.length > 140) {
      rt.sparks.shift();
    }
  }

  function spawnAwakenBurst(x, y) {
    const count = 20;
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count + ((i % 3) - 1) * 0.14;
      const spd = 70 + (i % 4) * 38;
      spawnSpark(
        x + Math.cos(a) * 14,
        y + Math.sin(a) * 14,
        Math.cos(a) * spd,
        Math.sin(a) * spd - 24,
        i % 3 === 0 ? '#fffbe0' : i % 2 === 0 ? '#ffd966' : '#7ce6d7',
        2.6 + (i % 3) * 1.1,
        0.55 + (i % 4) * 0.12
      );
    }
  }

  function playAwakenFanfare(index) {
    const base = 523.25 + index * 65;
    playTone(base, 0.16, 'triangle', 0.055, 0);
    playTone(base * 1.25, 0.22, 'sine', 0.042, 0.07);
    playTone(base * 1.5, 0.30, 'triangle', 0.036, 0.14);
  }

  function findNearestAimedSleepingGlyph(rt, mirror) {
    if (!mirror) return null;
    let best = null;
    let bestDiff = Infinity;
    for (const g of rt.glyphs) {
      if (g.awakened) continue;
      const targetAngle = Math.atan2(g.y - mirror.y, g.x - mirror.x);
      const diff = Math.abs(normalizeAngle(targetAngle - mirror.outAngle));
      if (diff < bestDiff) {
        bestDiff = diff;
        best = g;
      }
    }
    return best;
  }

  function cancelSunLock() {
    const sl = state.runtime && state.runtime.charms ? state.runtime.charms.sunLock : null;
    if (!sl || !sl.active) return false;
    sl.active = false;
    sl.remaining = 0;
    sl.trackedMirrorIndex = -1;
    sl.trackedGlyphIndex = -1;
    return true;
  }

  function activateSunLock() {
    if (state.mode !== STATES.PLAY || state.paused || state.openPanel) return false;
    const rt = state.runtime;
    const charm = rt.charms.sunLock;
    if (!charm.available || charm.active || charm.usesLeft <= 0) return false;

    const mirror = rt.mirrors[rt.selectedMirrorIndex];
    const target = findNearestAimedSleepingGlyph(rt, mirror);
    if (!mirror || !target) return false;

    charm.active = true;
    charm.used = true;
    charm.usesLeft -= 1;
    charm.remaining = charm.duration;
    charm.trackedMirrorIndex = mirror.index;
    charm.trackedGlyphIndex = target.index;

    aimMirrorAtPoint(mirror.index, target.x, target.y);
    spawnRipple(mirror.x, mirror.y, 'gold', 76);
    spawnRipple(target.x, target.y, 'gold', 84);
    playCharmSound('sunLock');
    announce(`Sun Lock activated on Glyph ${target.index + 1} for 8 seconds.`);
    return true;
  }

  function activateSkyWard() {
    if (state.mode !== STATES.PLAY || state.paused || state.openPanel) return false;
    const charm = state.runtime.charms.skyWard;
    if (!charm.available || charm.active || charm.usesLeft <= 0) return false;

    charm.active = true;
    charm.used = true;
    charm.usesLeft -= 1;
    charm.remaining = charm.duration;
    spawnRipple(state.runtime.sun.x, state.runtime.sun.y, 'teal', 120);
    playCharmSound('skyWard');
    announce('Sky Ward activated for 8 seconds.');
    return true;
  }

  function aimMirrorAtPoint(mirrorIndex, targetX, targetY) {
    const rt = state.runtime;
    const mirror = rt.mirrors[mirrorIndex];
    if (!mirror) return;

    const rawOutAngle = Math.atan2(targetY - mirror.y, targetX - mirror.x);
    mirror.outAngle = clampOutgoingAngle(rawOutAngle);
    mirror.lockedOutAngle = mirror.outAngle;
    updateMirrorNormalFromOutAngle(mirror, rt.sun.x, rt.sun.y);
  }

  /* ----------------------- Fixed 60 Hz Simulation ----------------------- */

  function updateBeamsAndOptics(level, rt) {
    const wardActive = rt.charms.skyWard.active;

    for (const g of rt.glyphs) {
      g.lit = false;
      g.litBeams = 0;
      g.litIntensity = 0;
    }

    for (const m of rt.mirrors) {
      // Keep outgoing angle clamped cleanly to [-172°, -8°].
      m.outAngle = clampOutgoingAngle(m.outAngle);
      updateMirrorNormalFromOutAngle(m, rt.sun.x, rt.sun.y);

      // Check cloud obstruction on sun-to-mirror segment (or active timed cloud block).
      let blocked = false;
      if (!wardActive) {
        if (rt.cloudState && rt.cloudState.blockTimer > 0) {
          blocked = true;
        } else {
          for (const c of rt.clouds) {
            if (segmentIntersectsEllipse(rt.sun.x, rt.sun.y, m.x, m.y, c.x, c.y, c.rx, c.ry)) {
              blocked = true;
              break;
            }
          }
        }
      }
      m.cloudBlocked = blocked;
      const cloudSurgeBlocking = !wardActive && rt.cloudState && rt.cloudState.blockTimer > 0;
      m.sunIntensity = cloudSurgeBlocking ? 0 : clamp((blocked ? 0.14 : 1) * rt.sun.lightLevel, 0.08, 1);

      const incoming = normalizeVec(m.x - rt.sun.x, m.y - rt.sun.y);
      const normalVec = { x: Math.cos(m.normalAngle), y: Math.sin(m.normalAngle) };
      // Physically compute outgoing direction via Law of Reflection: R = I - 2(I·N)N
      const refl = reflectDir(incoming.x, incoming.y, normalVec.x, normalVec.y);
      m.incomingDir = incoming;
      m.normalVec = normalVec;
      m.reflectedDir = refl;

      // Cast outgoing ray and stop at the NEAREST UNAWAKENED glyph hit.
      let bestDist = 1480;
      let hitIdx = -1;
      for (const g of rt.glyphs) {
        if (g.awakened) continue;
        const vx = g.x - m.x;
        const vy = g.y - m.y;
        const proj = vx * refl.x + vy * refl.y;
        if (proj < 14 || proj > bestDist) continue;
        const perp = Math.abs(vx * -refl.y + vy * refl.x);
        if (perp <= g.radius + 11) {
          bestDist = proj;
          hitIdx = g.index;
        }
      }

      m.hitGlyphIndex = hitIdx;
      const stopDist = hitIdx >= 0 ? Math.max(14, bestDist - rt.glyphs[hitIdx].radius * 0.85) : bestDist;
      m.hitPoint = {
        x: m.x + refl.x * stopDist,
        y: m.y + refl.y * stopDist
      };

      if (hitIdx >= 0) {
        const target = rt.glyphs[hitIdx];
        target.lit = true;
        target.litBeams += 1;
        // True additive charging: 20/s per illuminating beam (scaled by sun/cloud/eclipse intensity).
        target.litIntensity += m.sunIntensity;
      }
    }
  }

  function stepFixedPlay(dt) {
    const rt = state.runtime;
    const level = LEVELS[rt.chapterIndex];

    rt.tickCount += 1;
    rt.timeElapsed += dt;
    rt.timeLeft = Math.max(0, rt.duration - rt.timeElapsed);

    // Sun position & eclipse curve.
    rt.sun.progress = clamp(rt.timeElapsed / rt.duration, 0, 1);
    const pos = computeSunPosition(level, rt.sun.progress);
    rt.sun.x = pos.x;
    rt.sun.y = pos.y;

    if (level.eclipse.enabled) {
      const { startFrac, peakFrac, endFrac, minLight } = level.eclipse;
      let ecl = 0;
      if (rt.sun.progress >= startFrac && rt.sun.progress <= endFrac) {
        if (rt.sun.progress <= peakFrac) {
          ecl = (rt.sun.progress - startFrac) / Math.max(0.001, peakFrac - startFrac);
        } else {
          ecl = (endFrac - rt.sun.progress) / Math.max(0.001, endFrac - peakFrac);
        }
      }
      rt.sun.eclipseFactor = clamp(ecl, 0, 1);
      rt.sun.lightLevel = 1 - rt.sun.eclipseFactor * (1 - minLight);
    } else {
      rt.sun.eclipseFactor = 0;
      rt.sun.lightLevel = 1;
    }

    // Update charms timers & cooldowns.
    const sl = rt.charms.sunLock;
    if (sl.available && sl.active) {
      sl.remaining -= dt;
      const tracked = rt.glyphs[sl.trackedGlyphIndex];
      if (!tracked || tracked.awakened || sl.remaining <= 0) {
        cancelSunLock();
      }
    }

    const sw = rt.charms.skyWard;
    if (sw.available) {
      if (sw.active) {
        sw.remaining -= dt;
        if (sw.remaining <= 0) {
          sw.active = false;
          sw.remaining = 0;
          sw.cooldown = sw.cooldownMax;
        }
      } else if (sw.cooldown > 0) {
        sw.cooldown = Math.max(0, sw.cooldown - dt);
      }
    }

    // Keyboard beam adjustment is handled in discrete 2° / 6° (Shift) steps on keydown.

    // Wind & haboob disturbance: starts at 6s, then every 6-8s with 4s advance warning,
    // deflecting mirrors by 18-28° (shielded by Sky Ward) + sandy haze, particles & shake.
    if (level.wind.enabled) {
      const w = rt.wind;
      const minInt = level.wind.minInterval || 6;
      const maxInt = level.wind.maxInterval || 8;
      const warnLead = level.wind.warnLead || 4;
      const minDef = level.wind.minDeflectDeg || 18;
      const maxDef = level.wind.maxDeflectDeg || 28;
      const gustDur = level.wind.gustDuration || 0.9;

      const deterministicRand = (seed) => {
        const s = Math.sin(seed * 12.9898 + level.id * 78.233) * 43758.5453;
        return s - Math.floor(s);
      };

      w.gustPhase += (dt * Math.PI * 2) / Math.max(1, level.wind.gustPeriod);
      w.gustTimer = Math.max(0, w.gustTimer - dt);
      w.shakeTimer = Math.max(0, w.shakeTimer - dt);

      // Trigger gust when scheduled time arrives — prevented while Sky Ward is active.
      if (rt.charms.skyWard.active) {
        w.gustTimer = 0;
        w.shakeTimer = 0;
        w.warningActive = false;
        w.warningRemaining = 0;
        if (w.nextGustAt <= rt.timeElapsed + 1.5) {
          w.nextGustAt = rt.timeElapsed + 1.5;
        }
      } else {
        // 4-second advance warning before next gust.
        const wasWarn = w.warningActive;
        const timeToGust = w.nextGustAt - rt.timeElapsed;
        w.warningActive = timeToGust > 0 && timeToGust <= warnLead;
        w.warningRemaining = w.warningActive ? timeToGust : 0;
        if (w.warningActive && !wasWarn) {
          playWarningSound('wind');
        }

        if (rt.timeElapsed >= w.nextGustAt) {
          w.gustCount += 1;
          w.gustTimer = gustDur;
          w.shakeTimer = 0.75;
          w.warningActive = false;
          w.warningRemaining = 0;

          const deflections = [];
          rt.mirrors.forEach((m, idx) => {
            const rMag = deterministicRand(w.gustCount * 17 + idx * 31);
            const rDir = deterministicRand(w.gustCount * 43 + idx * 19);
            const magDeg = minDef + rMag * (maxDef - minDef);
            const sign = rDir >= 0.5 ? 1 : -1;
            const deltaDeg = sign * magDeg;
            const beforeDeg = (m.outAngle * 180) / Math.PI;
            m.outAngle = clampOutgoingAngle(m.outAngle + (deltaDeg * Math.PI) / 180);
            m.lockedOutAngle = m.outAngle;
            updateMirrorNormalFromOutAngle(m, rt.sun.x, rt.sun.y);
            const afterDeg = (m.outAngle * 180) / Math.PI;
            deflections.push({ requestedDeg: deltaDeg, actualDeg: afterDeg - beforeDeg });
            spawnRipple(m.x, m.y, 'gold', 70);
          });
          playTone(170, 0.24, 'sawtooth', 0.032);
          w.lastDeflectionDegs = deflections;

          const dblChance = level.wind.doubleGustChance || 0;
          if (!w.isDoubleFollowup && dblChance > 0 && deterministicRand(w.gustCount * 71 + 13) < dblChance) {
            w.isDoubleFollowup = true;
            w.doubleGustCount += 1;
            w.nextGustAt = rt.timeElapsed + 0.9;
          } else {
            w.isDoubleFollowup = false;
            const nextInterval = minInt + deterministicRand(w.gustCount * 59 + 7) * (maxInt - minInt);
            w.nextGustAt = rt.timeElapsed + nextInterval;
          }
        }
      }

      const gustBoost = w.gustTimer > 0 ? Math.sin((w.gustTimer / gustDur) * Math.PI) : 0;
      const warnSwirl = w.warningActive ? 0.35 * (1 - w.warningRemaining / warnLead) : 0;
      const strength = level.wind.baseStrength + (gustBoost + warnSwirl) * level.wind.gustStrength;
      w.current = strength;

      // Sandy haze swells during warning and peaks on gust (diminished when Sky Ward active).
      const targetHaze = rt.charms.skyWard.active
        ? 0.06
        : clamp(0.10 + warnSwirl * 0.35 + gustBoost * 0.42, 0.08, 0.52);
      w.hazeAlpha += (targetHaze - w.hazeAlpha) * Math.min(1, dt * 6);

      const dustSpeed = 240 + strength * 1250 + gustBoost * 460;
      for (const p of rt.dust) {
        p.x += dustSpeed * p.speedMul * dt;
        p.y += Math.sin(rt.timeElapsed * 2.8 + p.len) * 22 * dt;
        if (p.x > CANVAS_WIDTH + p.len) {
          p.x = -p.len;
        }
      }
    } else {
      rt.wind.current = 0;
      rt.wind.warningActive = false;
      rt.wind.warningRemaining = 0;
      rt.wind.shakeTimer = 0;
      rt.wind.hazeAlpha = 0;
    }

    // Timed cloud surge scheduler (Chapter 5: starts at 8s, every 8-11s, 1.5s warning, 2.6s block).
    const cs = rt.cloudState;
    if (cs && cs.enabled) {
      const cSched = level.cloudSchedule;
      const cRand = (seed) => {
        const s = Math.sin(seed * 23.1415 + level.id * 91.7) * 43758.5453;
        return s - Math.floor(s);
      };
      if (rt.charms.skyWard.active) {
        cs.blockTimer = 0;
        cs.warningActive = false;
        cs.warningRemaining = 0;
        if (cs.nextCloudAt <= rt.timeElapsed + 1.5) {
          cs.nextCloudAt = rt.timeElapsed + 1.5;
        }
      } else {
        const wasCloudWarn = cs.warningActive;
        cs.blockTimer = Math.max(0, cs.blockTimer - dt);
        const timeToCloud = cs.nextCloudAt - rt.timeElapsed;
        cs.warningActive = cs.blockTimer <= 0 && timeToCloud > 0 && timeToCloud <= cs.warnLead;
        cs.warningRemaining = cs.warningActive ? timeToCloud : 0;
        if (cs.warningActive && !wasCloudWarn) {
          playWarningSound('cloud');
        }

        if (rt.timeElapsed >= cs.nextCloudAt) {
          cs.eventCount += 1;
          cs.blockTimer = cs.blockDuration;
          cs.warningActive = false;
          cs.warningRemaining = 0;
          const nextCInt = cSched.minInterval + cRand(cs.eventCount * 37 + 5) * (cSched.maxInterval - cSched.minInterval);
          cs.nextCloudAt = rt.timeElapsed + nextCInt;
          playTone(196, 0.18, 'triangle', 0.03);
        }
      }
    }

    // Drifting clouds.
    for (const c of rt.clouds) {
      c.x += c.speed * dt;
      if (c.x - c.rx > CANVAS_WIDTH + 60) {
        c.x = -c.rx - 40;
      }
    }

    // Moving glyphstones.
    for (const g of rt.glyphs) {
      if (g.ampX > 0 || g.ampY > 0) {
        const w = rt.timeElapsed * g.speed + g.phase;
        g.x = g.baseX + Math.sin(w) * g.ampX;
        g.y = g.baseY + Math.cos(w * 1.3) * g.ampY;
      }
    }

    // Sun Lock auto-tracks the locked sleeping glyph as it moves.
    if (sl.active) {
      const tracked = rt.glyphs[sl.trackedGlyphIndex];
      if (!tracked || tracked.awakened) {
        cancelSunLock();
      } else {
        aimMirrorAtPoint(sl.trackedMirrorIndex, tracked.x, tracked.y);
      }
    }

    // Cast beams after updating sun, clouds, wind, and glyph positions.
    updateBeamsAndOptics(level, rt);

    // Emit glowing contact sparks where beams strike unawakened glyphstones.
    for (const m of rt.mirrors) {
      if (m.hitGlyphIndex >= 0 && m.hitPoint && (rt.tickCount + m.index) % 2 === 0) {
        const backX = -m.reflectedDir.x;
        const backY = -m.reflectedDir.y;
        const spread = Math.sin(rt.tickCount * 1.7 + m.index * 2.3) * 0.95;
        const cosS = Math.cos(spread);
        const sinS = Math.sin(spread);
        const vx = (backX * cosS - backY * sinS) * (58 + (rt.tickCount % 5) * 14);
        const vy = (backX * sinS + backY * cosS) * (58 + (rt.tickCount % 5) * 14) - 22;
        spawnSpark(
          m.hitPoint.x,
          m.hitPoint.y,
          vx,
          vy,
          rt.tickCount % 3 === 0 ? '#fffbe0' : rt.tickCount % 2 === 0 ? '#ffd86b' : '#7ce6d7',
          2.0 + (rt.tickCount % 2) * 0.9,
          0.26 + (rt.tickCount % 3) * 0.08
        );
      }
    }

    // Charge / decay glyphstones (0..100 scale, +20/s per illuminating beam).
    let chargeSum = 0;
    let awakened = 0;
    for (const g of rt.glyphs) {
      if (g.wakeFlash > 0) {
        g.wakeFlash = Math.max(0, g.wakeFlash - dt * 1.55);
      }

      if (g.awakened) {
        g.charge = GLYPH_CHARGE_MAX;
      } else if (g.lit) {
        const gain = GLYPH_CHARGE_PER_BEAM * g.litIntensity * dt;
        g.charge = clamp(g.charge + gain, 0, GLYPH_CHARGE_MAX);
        if (g.charge >= GLYPH_CHARGE_MAX) {
          g.charge = GLYPH_CHARGE_MAX;
          g.awakened = true;
          g.wakeFlash = 1;
          spawnRipple(g.x, g.y, 'gold', 112);
          spawnRipple(g.x, g.y, 'teal', 76);
          spawnAwakenBurst(g.x, g.y);
          playAwakenFanfare(awakened);
        }
      } else if (level.decayRate > 0) {
        g.charge = clamp(g.charge - level.decayRate * dt, 0, GLYPH_CHARGE_MAX);
      }

      if (g.awakened) awakened += 1;
      chargeSum += g.charge / GLYPH_CHARGE_MAX;
    }

    if (sl.active) {
      const tracked = rt.glyphs[sl.trackedGlyphIndex];
      if (!tracked || tracked.awakened) {
        cancelSunLock();
      }
    }

    rt.awakenedCount = awakened;
    rt.totalCharge = rt.glyphs.length > 0 ? chargeSum / rt.glyphs.length : 0;
    rt.heartCharge = rt.totalCharge;

    // Update contact sparks and awakening burst particles.
    for (let i = rt.sparks.length - 1; i >= 0; i--) {
      const sp = rt.sparks[i];
      sp.life += dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= 0.94;
      sp.vy += 120 * dt;
      if (sp.life >= sp.duration) {
        rt.sparks.splice(i, 1);
      }
    }

    // Update expanding tap/aim/awaken ripples.
    for (let i = rt.ripples.length - 1; i >= 0; i--) {
      const rp = rt.ripples[i];
      rp.life += dt;
      const p = clamp(rp.life / rp.duration, 0, 1);
      rp.radius = 10 + (rp.maxRadius - 10) * (1 - (1 - p) * (1 - p));
      if (rp.life >= rp.duration) {
        rt.ripples.splice(i, 1);
      }
    }

    if (awakened === rt.glyphs.length && rt.glyphs.length > 0) {
      rt.allAwakenedHoldTime += dt;
      if (rt.allAwakenedHoldTime >= WIN_HOLD_SECONDS) {
        enterResultState();
      }
    } else {
      rt.allAwakenedHoldTime = 0;
      if (rt.timeLeft <= 0) {
        const reason = level.eclipse.enabled ? 'Eclipse' : 'Sunset';
        enterLoseState(reason);
      }
    }
  }

  function stepFixed(dt) {
    state.fixedStepsTotal += 1;

    if (state.resetConfirmTimer > 0) {
      state.resetConfirmTimer = Math.max(0, state.resetConfirmTimer - dt);
      updateResetButtonUI();
    }

    if (state.mode === STATES.MENU) {
      state.menuElapsed += dt;
      return;
    }

    if (state.mode === STATES.RESULT || state.mode === STATES.LOSE) {
      state.menuElapsed += dt;
      return;
    }

    if (state.mode === STATES.PLAY && !state.paused && !state.openPanel) {
      stepFixedPlay(dt);
    }
  }

  /* ----------------------- Pointer Aiming Controls ----------------------- */

  function getCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
    if (!rect || rect.width === 0 || rect.height === 0) return { x: CANVAS_WIDTH * 0.5, y: CANVAS_HEIGHT * 0.5 };
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((clientY - rect.top) / rect.height) * CANVAS_HEIGHT
    };
  }

  function findMirrorNear(x, y, maxDist = MIRROR_TOUCH_RADIUS) {
    let best = -1;
    let bestD = maxDist;
    for (const m of state.runtime.mirrors) {
      const d = Math.hypot(m.x - x, m.y - y);
      if (d < bestD) {
        bestD = d;
        best = m.index;
      }
    }
    return best;
  }

  if (canvas.addEventListener) {
    canvas.addEventListener('pointerdown', (e) => {
      if (state.mode !== STATES.PLAY || state.paused || state.openPanel) return;
      const pt = getCanvasCoords(e.clientX, e.clientY);
      const hitMirror = findMirrorNear(pt.x, pt.y, MIRROR_TOUCH_RADIUS);
      if (hitMirror >= 0) {
        state.runtime.selectedMirrorIndex = hitMirror;
        state.runtime.isAiming = true;
        state.runtime.aimTarget = pt;
        state.runtime.hoverPoint = pt;
        const m = state.runtime.mirrors[hitMirror];
        spawnRipple(m.x, m.y, 'gold', 76);
        playSelectSound(hitMirror);
      } else {
        // Clicking/tapping anywhere else aims the currently selected mirror's outgoing beam there.
        cancelSunLock();
        aimMirrorAtPoint(state.runtime.selectedMirrorIndex, pt.x, pt.y);
        state.runtime.isAiming = true;
        state.runtime.aimTarget = pt;
        state.runtime.hoverPoint = pt;
        const hitsGlyph = state.runtime.glyphs.some(
          (g) => !g.awakened && Math.hypot(g.x - pt.x, g.y - pt.y) <= g.radius + 14
        );
        spawnRipple(pt.x, pt.y, hitsGlyph ? 'teal' : 'gold', hitsGlyph ? 64 : 52);
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (state.mode !== STATES.PLAY || state.paused || state.openPanel) {
        updateCanvasCursor();
        return;
      }
      const pt = getCanvasCoords(e.clientX, e.clientY);
      state.runtime.hoverPoint = pt;
      if (state.runtime.isAiming) {
        cancelSunLock();
        aimMirrorAtPoint(state.runtime.selectedMirrorIndex, pt.x, pt.y);
        state.runtime.aimTarget = pt;
      }
      updateCanvasCursor(pt);
    });

    const stopAim = () => {
      state.runtime.isAiming = false;
      state.runtime.aimTarget = null;
      updateCanvasCursor();
    };
    canvas.addEventListener('pointerup', stopAim);
    canvas.addEventListener('pointercancel', stopAim);
    canvas.addEventListener('pointerleave', () => {
      stopAim();
      state.runtime.hoverPoint = null;
      updateCanvasCursor();
    });
  }

  /* ----------------------- UI & Keyboard Wiring ----------------------- */

  if (ui.btnStart) ui.btnStart.addEventListener('click', startOrAdvance);
  if (ui.btnRestart) ui.btnRestart.addEventListener('click', restartChapter);
  if (ui.btnPause) ui.btnPause.addEventListener('click', togglePause);
  if (ui.btnChapter) ui.btnChapter.addEventListener('click', () => togglePanel('chapterPanel'));
  if (ui.btnSound) ui.btnSound.addEventListener('click', toggleSound);
  if (ui.btnResults) ui.btnResults.addEventListener('click', () => togglePanel('resultsPanel'));
  if (ui.btnTheme) ui.btnTheme.addEventListener('click', toggleTheme);
  if (ui.btnResetRecords) ui.btnResetRecords.addEventListener('click', handleResetRecordsClick);
  if (ui.resultsRetryBtn) ui.resultsRetryBtn.addEventListener('click', restartChapter);
  if (ui.resultsNextBtn) ui.resultsNextBtn.addEventListener('click', startOrAdvance);
  if (ui.outcomeReturnBtn) ui.outcomeReturnBtn.addEventListener('click', returnToMenu);
  if (ui.outcomeChaptersBtn) ui.outcomeChaptersBtn.addEventListener('click', () => togglePanel('chapterPanel'));
  if (ui.outcomeRetryBtn) ui.outcomeRetryBtn.addEventListener('click', restartChapter);
  if (ui.outcomeNextBtn) ui.outcomeNextBtn.addEventListener('click', startOrAdvance);

  const closeButtons = document.querySelectorAll ? document.querySelectorAll('[data-close-panel]') : [];
  closeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      closePanels();
      playTone(340, 0.06, 'sine', 0.03);
    });
  });

  window.addEventListener('keydown', (event) => {
    const tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    const key = event.key.toLowerCase();
    state.keysHeld.add(key);

    // Keyboard navigation inside Sunset Chapter Menu
    if (state.openPanel === 'chapterPanel') {
      const maxUnlockedIdx = clamp(state.records.unlockedChapter - 1, 0, LEVELS.length - 1);
      if (key === 'arrowright' || key === 'arrowdown' || key === 'd' || key === 's') {
        event.preventDefault();
        state.menuFocusIndex = (state.menuFocusIndex + 1) % (maxUnlockedIdx + 1);
        renderChapterPanel();
        playTone(460, 0.04, 'sine', 0.025);
        return;
      }
      if (key === 'arrowleft' || key === 'arrowup' || key === 'a' || key === 'w') {
        event.preventDefault();
        state.menuFocusIndex = (state.menuFocusIndex - 1 + (maxUnlockedIdx + 1)) % (maxUnlockedIdx + 1);
        renderChapterPanel();
        playTone(460, 0.04, 'sine', 0.025);
        return;
      }
      if ((event.key === 'Enter' || event.key === ' ') && tag !== 'button') {
        event.preventDefault();
        loadChapter(state.menuFocusIndex, STATES.PLAY);
        return;
      }
      if (/^[1-5]$/.test(key)) {
        const idx = parseInt(key, 10) - 1;
        if (idx <= maxUnlockedIdx) {
          event.preventDefault();
          loadChapter(idx, STATES.PLAY);
        }
        return;
      }
    }

    if (event.key === 'Enter' && tag !== 'button') {
      event.preventDefault();
      startOrAdvance();
    } else if (key === 'r') {
      event.preventDefault();
      if (state.mode !== STATES.MENU) {
        restartChapter();
      }
    } else if (event.key === 'Escape' || key === 'p') {
      event.preventDefault();
      togglePause();
    } else if (key === 'l' || key === 't') {
      event.preventDefault();
      togglePanel('chapterPanel');
    } else if (key === 'm') {
      event.preventDefault();
      toggleSound();
    } else if (key === 'q') {
      event.preventDefault();
      activateSunLock();
    } else if (key === 'e') {
      event.preventDefault();
      activateSkyWard();
    } else if (event.key === 'Tab' && state.mode === STATES.PLAY && !state.paused && !state.openPanel) {
      event.preventDefault();
      const count = state.runtime.mirrors.length;
      if (count > 0) {
        const delta = event.shiftKey ? -1 : 1;
        state.runtime.selectedMirrorIndex = (state.runtime.selectedMirrorIndex + delta + count) % count;
        const m = state.runtime.mirrors[state.runtime.selectedMirrorIndex];
        if (m) spawnRipple(m.x, m.y, 'gold', 64);
        playSelectSound(state.runtime.selectedMirrorIndex);
      }
    } else if (/^[1-3]$/.test(key) && state.mode === STATES.PLAY && !state.paused && !state.openPanel) {
      const idx = parseInt(key, 10) - 1;
      if (idx < state.runtime.mirrors.length) {
        state.runtime.selectedMirrorIndex = idx;
        const m = state.runtime.mirrors[idx];
        if (m) spawnRipple(m.x, m.y, 'gold', 64);
        playSelectSound(idx);
      }
    } else if (
      (key === 'a' || key === 'd' || key === 'arrowleft' || key === 'arrowright') &&
      state.mode === STATES.PLAY &&
      !state.paused &&
      !state.openPanel
    ) {
      event.preventDefault();
      const selMirror = state.runtime.mirrors[state.runtime.selectedMirrorIndex];
      if (selMirror) {
        cancelSunLock();
        const dir = key === 'd' || key === 'arrowright' ? 1 : -1;
        const stepDeg = event.shiftKey ? KEY_STEP_COARSE_DEG : KEY_STEP_FINE_DEG;
        const stepRad = (stepDeg * Math.PI) / 180;
        selMirror.outAngle = clampOutgoingAngle(selMirror.outAngle + dir * stepRad);
        selMirror.lockedOutAngle = selMirror.outAngle;
        updateMirrorNormalFromOutAngle(selMirror, state.runtime.sun.x, state.runtime.sun.y);
      }
    }
  });

  window.addEventListener('keyup', (event) => {
    state.keysHeld.delete(event.key.toLowerCase());
  });

  if (document.addEventListener) {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        pauseForHiddenTab();
      }
    });
  }
  window.addEventListener('blur', pauseForHiddenTab);

  /* ----------------------- Deterministic Starfield ----------------------- */

  const STARS = Object.freeze(
    Array.from({ length: 84 }, (_, i) => {
      const seedA = Math.sin((i + 1) * 12.9898) * 43758.5453;
      const seedB = Math.sin((i + 1) * 78.233) * 24634.6345;
      const seedC = Math.sin((i + 1) * 39.425) * 17931.1234;
      const frac = (n) => n - Math.floor(n);
      const rx = frac(seedA);
      const ry = frac(seedB);
      const rz = frac(seedC);
      return Object.freeze({
        x: 24 + rx * (CANVAS_WIDTH - 48),
        y: 14 + ry * 320,
        radius: 0.9 + rz * 1.9,
        phase: rz * Math.PI * 2,
        speed: 1.2 + rx * 2.4,
        sparkle: i % 11 === 0
      });
    })
  );

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  function lerpColor(hexA, hexB, t) {
    const k = clamp(t, 0, 1);
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const r = Math.round(a[0] + (b[0] - a[0]) * k);
    const g = Math.round(a[1] + (b[1] - a[1]) * k);
    const bl = Math.round(a[2] + (b[2] - a[2]) * k);
    return `rgb(${r}, ${g}, ${bl})`;
  }

  /* ----------------------- Canvas Rendering ----------------------- */

  function drawSky(pal, sunX, sunY, eclipseFactor, sunProgress = 0.5, skyPreset = 'default') {
    const t = state.menuElapsed + state.runtime.timeElapsed;
    // Daylight factor is highest near midday (sunProgress ~ 0.5), dimmer at dawn/sunset.
    const dayArc = Math.sin(clamp(sunProgress, 0, 1) * Math.PI);
    const twilight = clamp(1 - dayArc * 0.92 + eclipseFactor * 0.85, 0, 1);
    const isBrightMorning = skyPreset === 'morning';
    const isEclipseSky = skyPreset === 'eclipse';

    const sky = ctx.createLinearGradient(0, 0, 0, 520);
    if (isEclipseSky) {
      // Deep dark eclipse palette: obsidian-indigo zenith -> smoky plum -> shadowed amber dusk.
      sky.addColorStop(0.0, lerpColor('#090b17', '#05060d', eclipseFactor * 0.7));
      sky.addColorStop(0.28, lerpColor('#1c142a', '#110b1c', eclipseFactor * 0.65));
      sky.addColorStop(0.56, lerpColor('#3b1d28', '#22101a', eclipseFactor * 0.6));
      sky.addColorStop(0.82, lerpColor('#5e2d25', '#381918', eclipseFactor * 0.55));
      sky.addColorStop(1.0, lerpColor('#7d422a', '#4d2318', eclipseFactor * 0.5));
    } else if (isBrightMorning) {
      // Crisp bright morning sky: cerulean upper sky warming into golden sunrise horizon.
      sky.addColorStop(0.0, lerpColor('#3f7fc4', '#2c5b96', twilight * 0.45));
      sky.addColorStop(0.28, lerpColor('#78b4e3', '#5f8fc0', twilight * 0.45));
      sky.addColorStop(0.58, lerpColor('#cbe3ef', '#b8b7b4', twilight * 0.4));
      sky.addColorStop(0.82, lerpColor('#ffe7a8', '#f5c77e', twilight * 0.45));
      sky.addColorStop(1.0, lerpColor('#fff2c4', '#f2ba68', twilight * 0.45));
    } else if (state.theme === 'dark') {
      sky.addColorStop(0.0, lerpColor('#242f52', '#101222', twilight));
      sky.addColorStop(0.28, lerpColor('#634138', '#2a1d32', twilight * 0.8));
      sky.addColorStop(0.56, lerpColor('#d1823c', '#8f472e', twilight * 0.72));
      sky.addColorStop(0.80, lerpColor('#f2c771', '#d1783c', twilight * 0.65));
      sky.addColorStop(1.0, lerpColor('#f6d794', '#c06b34', twilight * 0.6));
    } else {
      sky.addColorStop(0.0, lerpColor('#5c89b8', '#415078', twilight * 0.65));
      sky.addColorStop(0.28, lerpColor('#c2a586', '#8d6c68', twilight * 0.55));
      sky.addColorStop(0.58, lerpColor('#f2cb80', '#df8d52', twilight * 0.55));
      sky.addColorStop(0.82, lerpColor('#fce4a8', '#f0b26a', twilight * 0.55));
      sky.addColorStop(1.0, lerpColor('#ffe9b8', '#e59d54', twilight * 0.5));
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle eclipse twilight wash.
    if (eclipseFactor > 0.01) {
      ctx.fillStyle = `rgba(14, 10, 24, ${eclipseFactor * 0.44})`;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    // Twinkling stars (bright in dark eclipse sky, prominent in dark theme, faint in bright morning).
    const baseStarAlpha = isEclipseSky
      ? 0.68 + eclipseFactor * 0.3
      : isBrightMorning
        ? 0.05 + eclipseFactor * 0.6
        : state.theme === 'dark'
          ? 0.34 + twilight * 0.58
          : 0.08 + eclipseFactor * 0.72 + twilight * 0.16;
    if (baseStarAlpha > 0.04) {
      ctx.save();
      for (const s of STARS) {
        const yFade = clamp(1 - s.y / 360, 0, 1);
        const twinkle = 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
        const alpha = baseStarAlpha * yFade * twinkle;
        if (alpha <= 0.02) continue;

        ctx.fillStyle = `rgba(255, 246, 214, ${alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();

        if (s.sparkle && alpha > 0.25) {
          ctx.strokeStyle = `rgba(255, 248, 224, ${alpha * 0.85})`;
          ctx.lineWidth = 1;
          const arm = s.radius * 3.1;
          ctx.beginPath();
          ctx.moveTo(s.x - arm, s.y);
          ctx.lineTo(s.x + arm, s.y);
          ctx.moveTo(s.x, s.y - arm);
          ctx.lineTo(s.x, s.y + arm);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Atmospheric horizon glow band.
    const horizonGrad = ctx.createLinearGradient(0, 390, 0, 520);
    horizonGrad.addColorStop(0.0, 'rgba(255, 224, 150, 0)');
    horizonGrad.addColorStop(0.55, `rgba(255, 214, 128, ${state.theme === 'dark' ? 0.26 : 0.38})`);
    horizonGrad.addColorStop(1.0, `rgba(240, 168, 84, ${state.theme === 'dark' ? 0.18 : 0.28})`);
    ctx.fillStyle = horizonGrad;
    ctx.fillRect(0, 390, CANVAS_WIDTH, 130);

    // Subtle crisp desert horizon line shimmer.
    ctx.save();
    ctx.strokeStyle = `rgba(255, 240, 196, ${0.22 * (1 - eclipseFactor * 0.5)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 474);
    ctx.lineTo(CANVAS_WIDTH, 474);
    ctx.stroke();
    ctx.restore();

    // Volumetric sun halo & corona.
    const pulse = 1 + Math.sin(t * 1.15) * 0.03;
    const glowScale = 1 - eclipseFactor * 0.22;
    const outerGlow = ctx.createRadialGradient(sunX, sunY, 14, sunX, sunY, 265 * pulse * glowScale);
    outerGlow.addColorStop(0.0, `rgba(255, 248, 208, ${0.92 * (1 - eclipseFactor * 0.28)})`);
    outerGlow.addColorStop(0.22, `rgba(255, 214, 122, ${0.46 * (1 - eclipseFactor * 0.24)})`);
    outerGlow.addColorStop(0.55, 'rgba(232, 148, 60, 0.16)');
    outerGlow.addColorStop(1.0, 'rgba(232, 148, 60, 0)');
    ctx.fillStyle = outerGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 265 * pulse * glowScale, 0, Math.PI * 2);
    ctx.fill();

    // Delicate rotating sun rays.
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(t * 0.045);
    ctx.strokeStyle = `rgba(255, 240, 188, ${0.18 * (1 - eclipseFactor * 0.35)})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      const inner = i % 2 === 0 ? 60 : 66;
      const outer = i % 2 === 0 ? 128 : 98;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
      ctx.stroke();
    }
    ctx.restore();

    // Blazing solar disc.
    const disc = ctx.createRadialGradient(sunX, sunY - 10, 6, sunX, sunY, 48);
    disc.addColorStop(0.0, '#fffef2');
    disc.addColorStop(0.68, '#ffe394');
    disc.addColorStop(1.0, '#f3ad4a');
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 48, 0, Math.PI * 2);
    ctx.fill();

    // Dark moon crossing smoothly across the sun during the eclipse.
    if (isEclipseSky || eclipseFactor > 0.01) {
      const sweep = clamp((sunProgress - 0.5) * 2, -1, 1);
      const offsetX = isEclipseSky ? sweep * 52 : (1 - eclipseFactor) * 44;
      const offsetY = isEclipseSky ? -sweep * 10 : -(1 - eclipseFactor) * 8;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 198, 122, ${0.42 + eclipseFactor * 0.45})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 49, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#07060d';
      ctx.beginPath();
      ctx.arc(sunX + offsetX, sunY + offsetY, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Sky Ward dome halo around the sun when active.
    if (state.mode === STATES.PLAY && state.runtime.charms.skyWard.active) {
      ctx.save();
      ctx.strokeStyle = 'rgba(124, 230, 215, 0.82)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 238, 178, 0.36)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  /* ----------------------- Offscreen Static Artwork Cache ----------------------- */

  const staticCache = {
    canvas: null,
    ctx: null,
    theme: null,
    rebuilds: 0
  };

  const OBELISKS = Object.freeze([
    Object.freeze({ x: 192, baseY: 588, height: 186, baseW: 26, topW: 14, side: 'left' }),
    Object.freeze({ x: 422, baseY: 588, height: 152, baseW: 22, topW: 12, side: 'left' }),
    Object.freeze({ x: 858, baseY: 588, height: 152, baseW: 22, topW: 12, side: 'right' }),
    Object.freeze({ x: 1088, baseY: 588, height: 186, baseW: 26, topW: 14, side: 'right' })
  ]);

  const SUNWELL_POOL = Object.freeze({
    cx: 640,
    cy: 628,
    rimRx: 170,
    rimRy: 55,
    waterRx: 150,
    waterRy: 43
  });

  function renderStaticDunes(c, pal, theme) {
    // 1. Distant hazy golden sand dunes.
    const farGrad = c.createLinearGradient(0, 428, 0, 560);
    farGrad.addColorStop(0, theme === 'dark' ? '#b87639' : '#dfb06d');
    farGrad.addColorStop(1, pal.duneFar);
    c.fillStyle = farGrad;
    c.beginPath();
    c.moveTo(0, 488);
    c.quadraticCurveTo(180, 434, 385, 474);
    c.quadraticCurveTo(590, 514, 795, 452);
    c.quadraticCurveTo(1000, 396, 1170, 456);
    c.lineTo(CANVAS_WIDTH, 470);
    c.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
    c.lineTo(0, CANVAS_HEIGHT);
    c.closePath();
    c.fill();

    c.save();
    c.strokeStyle = theme === 'dark' ? 'rgba(255, 224, 152, 0.28)' : 'rgba(255, 246, 208, 0.52)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, 488);
    c.quadraticCurveTo(180, 434, 385, 474);
    c.quadraticCurveTo(590, 514, 795, 452);
    c.quadraticCurveTo(1000, 396, 1170, 456);
    c.lineTo(CANVAS_WIDTH, 470);
    c.stroke();
    c.restore();

    // 2. Mid dune ridge.
    const midGrad = c.createLinearGradient(0, 488, 0, 610);
    midGrad.addColorStop(0, theme === 'dark' ? '#955a27' : '#c98e49');
    midGrad.addColorStop(1, pal.duneMid);
    c.fillStyle = midGrad;
    c.beginPath();
    c.moveTo(0, 528);
    c.quadraticCurveTo(220, 476, 468, 534);
    c.quadraticCurveTo(730, 588, 995, 502);
    c.quadraticCurveTo(1145, 458, CANVAS_WIDTH, 512);
    c.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
    c.lineTo(0, CANVAS_HEIGHT);
    c.closePath();
    c.fill();

    // Shaded slip face on far right mid-dune.
    c.fillStyle = theme === 'dark' ? 'rgba(42, 22, 10, 0.28)' : 'rgba(92, 52, 18, 0.16)';
    c.beginPath();
    c.moveTo(995, 502);
    c.quadraticCurveTo(1110, 535, CANVAS_WIDTH, 560);
    c.lineTo(CANVAS_WIDTH, 600);
    c.lineTo(860, 600);
    c.closePath();
    c.fill();

    // 3. Sweeping foreground dune shoulders flanking the courtyard.
    c.fillStyle = theme === 'dark' ? '#5e3718' : '#9c642e';
    c.beginPath();
    c.moveTo(0, 566);
    c.quadraticCurveTo(150, 524, 300, 588);
    c.lineTo(0, 588);
    c.closePath();
    c.fill();

    c.beginPath();
    c.moveTo(CANVAS_WIDTH, 562);
    c.quadraticCurveTo(1120, 520, 980, 588);
    c.lineTo(CANVAS_WIDTH, 588);
    c.closePath();
    c.fill();

    // Wind-rippled curves on the mid dunes.
    c.save();
    c.strokeStyle = 'rgba(255, 228, 168, 0.12)';
    c.lineWidth = 1;
    for (let r = 0; r < 4; r++) {
      const y = 516 + r * 14;
      c.beginPath();
      c.moveTo(80 + r * 28, y);
      c.quadraticCurveTo(260 + r * 12, y - 6, 420 + r * 18, y + 4);
      c.stroke();

      c.beginPath();
      c.moveTo(810 - r * 18, y + 4);
      c.quadraticCurveTo(960, y - 8, 1140 - r * 22, y + 2);
      c.stroke();
    }
    c.restore();
  }

  function renderPerspectiveStoneFloor(c, pal, theme) {
    const floorTop = 588;
    const vanishX = CANVAS_WIDTH * 0.5;
    const vanishY = 410;
    const courses = [588, 601, 616, 634, 656, 682, 720];
    const colCount = 12;

    const projectX = (topX, y) => {
      const t = (y - vanishY) / (floorTop - vanishY);
      return vanishX + (topX - vanishX) * t;
    };

    // Base sandstone floor gradient.
    const floor = c.createLinearGradient(0, floorTop, 0, CANVAS_HEIGHT);
    floor.addColorStop(0, pal.floorTop);
    floor.addColorStop(1, pal.floorBottom);
    c.fillStyle = floor;
    c.fillRect(0, floorTop, CANVAS_WIDTH, CANVAS_HEIGHT - floorTop);

    // Individual alternating carved flagstones in true perspective.
    for (let row = 0; row < courses.length - 1; row++) {
      const y0 = courses[row];
      const y1 = courses[row + 1];
      const stagger = (row % 2) * 0.5;

      for (let col = -2; col < colCount + 2; col++) {
        const topLeft = ((col + stagger) / colCount) * CANVAS_WIDTH;
        const topRight = ((col + 1 + stagger) / colCount) * CANVAS_WIDTH;
        const x0 = projectX(topLeft, y0);
        const x1 = projectX(topRight, y0);
        const x2 = projectX(topRight, y1);
        const x3 = projectX(topLeft, y1);

        const tone = ((row * 7 + col * 3) & 3);
        if (tone === 0) {
          c.fillStyle = theme === 'dark' ? 'rgba(255, 224, 160, 0.055)' : 'rgba(255, 244, 210, 0.14)';
        } else if (tone === 2) {
          c.fillStyle = theme === 'dark' ? 'rgba(18, 10, 4, 0.14)' : 'rgba(84, 48, 18, 0.09)';
        } else {
          continue;
        }

        c.beginPath();
        c.moveTo(x0, y0);
        c.lineTo(x1, y0);
        c.lineTo(x2, y1);
        c.lineTo(x3, y1);
        c.closePath();
        c.fill();
      }
    }

    // Radiating perspective stone seams converging to horizon vanishing point.
    c.save();
    c.strokeStyle = pal.seam;
    c.lineWidth = 1.4;
    for (let col = -2; col <= colCount + 2; col++) {
      const topX = (col / colCount) * CANVAS_WIDTH;
      const botX = projectX(topX, CANVAS_HEIGHT);
      c.beginPath();
      c.moveTo(topX, floorTop);
      c.lineTo(botX, CANVAS_HEIGHT);
      c.stroke();
    }

    // Foreshortened horizontal course lines + crisp bevel edge highlights.
    for (let r = 0; r < courses.length - 1; r++) {
      const cy = courses[r];
      c.strokeStyle = r === 0 ? pal.ring : pal.seam;
      c.lineWidth = r === 0 ? 2 : 1.4;
      c.beginPath();
      c.moveTo(0, cy);
      c.lineTo(CANVAS_WIDTH, cy);
      c.stroke();

      c.strokeStyle = 'rgba(255, 232, 178, 0.08)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(0, cy + 1.5);
      c.lineTo(CANVAS_WIDTH, cy + 1.5);
      c.stroke();
    }
    c.restore();
  }

  function renderObelisk(c, ob, pal, theme) {
    const { x, baseY, height, baseW, topW, side } = ob;
    const topY = baseY - height;
    const tipY = topY - 26;
    const halfBase = baseW * 0.5;
    const halfTop = topW * 0.5;

    // Stepped sandstone plinth.
    c.fillStyle = pal.pylon;
    c.fillRect(x - halfBase - 12, baseY - 12, baseW + 24, 12);
    c.fillStyle = pal.pylonCornice;
    c.fillRect(x - halfBase - 7, baseY - 22, baseW + 14, 10);

    // Tapered shaft split into sunlit center-facing facet & shaded outer facet.
    const litColor = theme === 'dark' ? '#6d4423' : '#ae7136';
    const shadeColor = theme === 'dark' ? '#3f2410' : '#70441f';

    // Left facet.
    c.fillStyle = side === 'left' ? shadeColor : litColor;
    c.beginPath();
    c.moveTo(x - halfBase, baseY - 22);
    c.lineTo(x, baseY - 22);
    c.lineTo(x, topY);
    c.lineTo(x - halfTop, topY);
    c.closePath();
    c.fill();

    // Right facet.
    c.fillStyle = side === 'left' ? litColor : shadeColor;
    c.beginPath();
    c.moveTo(x, baseY - 22);
    c.lineTo(x + halfBase, baseY - 22);
    c.lineTo(x + halfTop, topY);
    c.lineTo(x, topY);
    c.closePath();
    c.fill();

    // Central carved hieroglyphic seam and horizontal glyph ticks.
    c.save();
    c.strokeStyle = 'rgba(246, 213, 152, 0.28)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x, baseY - 28);
    c.lineTo(x, topY + 6);
    c.stroke();

    c.fillStyle = 'rgba(255, 224, 152, 0.34)';
    for (let gy = topY + 20; gy < baseY - 36; gy += 22) {
      c.fillRect(x - 4, gy, 8, 2.5);
      c.fillRect(x - 2.5, gy + 6, 5, 2);
    }
    c.restore();

    // Gilded pyramidion cap catching sunlight.
    const capLit = '#ffe394';
    const capShade = '#b8762a';
    c.fillStyle = side === 'left' ? capShade : capLit;
    c.beginPath();
    c.moveTo(x - halfTop, topY);
    c.lineTo(x, topY);
    c.lineTo(x, tipY);
    c.closePath();
    c.fill();

    c.fillStyle = side === 'left' ? capLit : capShade;
    c.beginPath();
    c.moveTo(x, topY);
    c.lineTo(x + halfTop, topY);
    c.lineTo(x, tipY);
    c.closePath();
    c.fill();
  }

  function renderOvalSunwellPool(c, pal, theme) {
    const { cx, cy, rimRx, rimRy, waterRx, waterRy } = SUNWELL_POOL;

    // Outer shadow apron grounding the pool rim into the stone floor.
    c.save();
    c.fillStyle = 'rgba(18, 10, 4, 0.42)';
    c.beginPath();
    c.ellipse(cx, cy + 5, rimRx + 10, rimRy + 6, 0, 0, Math.PI * 2);
    c.fill();

    // Raised carved sandstone coping rim.
    const rimGrad = c.createLinearGradient(cx, cy - rimRy, cx, cy + rimRy);
    rimGrad.addColorStop(0, pal.pillarCap);
    rimGrad.addColorStop(0.5, pal.pylonCornice);
    rimGrad.addColorStop(1, pal.pylon);
    c.fillStyle = rimGrad;
    c.beginPath();
    c.ellipse(cx, cy, rimRx, rimRy, 0, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = 'rgba(255, 232, 174, 0.34)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(cx, cy, rimRx - 2, rimRy - 1.5, 0, 0, Math.PI * 2);
    c.stroke();

    // 12 carved golden meridian/rune ticks around the oval rim.
    c.strokeStyle = 'rgba(255, 224, 148, 0.46)';
    c.lineWidth = 1.6;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * (waterRx + 4), cy + Math.sin(a) * (waterRy + 2));
      c.lineTo(cx + Math.cos(a) * (rimRx - 5), cy + Math.sin(a) * (rimRy - 3));
      c.stroke();
    }

    // Inner recessed oval sacred water basin.
    const waterGrad = c.createRadialGradient(cx, cy - 6, 12, cx, cy, waterRx);
    if (theme === 'dark') {
      waterGrad.addColorStop(0.0, '#1f6a74');
      waterGrad.addColorStop(0.52, '#133e4c');
      waterGrad.addColorStop(1.0, '#0a1f29');
    } else {
      waterGrad.addColorStop(0.0, '#3ca0ab');
      waterGrad.addColorStop(0.55, '#1e6978');
      waterGrad.addColorStop(1.0, '#103c4a');
    }
    c.fillStyle = waterGrad;
    c.beginPath();
    c.ellipse(cx, cy + 1, waterRx, waterRy, 0, 0, Math.PI * 2);
    c.fill();

    // Inner shadowed stone lip overhanging the water.
    c.strokeStyle = 'rgba(12, 8, 4, 0.58)';
    c.lineWidth = 3.5;
    c.beginPath();
    c.ellipse(cx, cy + 1, waterRx, waterRy, 0, 0, Math.PI * 2);
    c.stroke();

    // Central sunken plinth island supporting the Heart Crystal.
    c.fillStyle = pal.pylon;
    c.beginPath();
    c.ellipse(cx, cy + 8, 46, 14, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = pal.pylonCornice;
    c.beginPath();
    c.ellipse(cx, cy + 3, 36, 10, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(255, 224, 152, 0.45)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(cx, cy + 3, 36, 10, 0, 0, Math.PI * 2);
    c.stroke();

    c.restore();
  }

  function renderStaticTemple(c, pal, theme) {
    const drawPylon = (x, mirrorDir) => {
      const topLeftX = mirrorDir > 0 ? x + 26 : x - 152;
      const topWidth = 126;

      c.fillStyle = pal.pylon;
      c.beginPath();
      c.moveTo(x, 588);
      c.lineTo(x + 26 * mirrorDir, 326);
      c.lineTo(x + 152 * mirrorDir, 326);
      c.lineTo(x + 178 * mirrorDir, 588);
      c.closePath();
      c.fill();

      c.fillStyle = pal.pylonCornice;
      c.fillRect(topLeftX - 10, 310, topWidth + 20, 16);
      c.fillRect(topLeftX - 4, 326, topWidth + 8, 8);

      c.fillStyle = 'rgba(246, 213, 152, 0.14)';
      c.fillRect(topLeftX + 6, 356, topWidth - 12, 5);
      c.fillRect(topLeftX + 2, 412, topWidth - 4, 4);

      c.fillStyle = pal.pylonNiche;
      c.fillRect(topLeftX + 42, 392, 42, 196);
    };

    drawPylon(16, 1);
    drawPylon(CANVAS_WIDTH - 16, -1);

    // Fluted sandstone colonnade pillars.
    const drawPillar = (px, topY, height, width) => {
      c.fillStyle = pal.pillar;
      c.fillRect(px, topY, width, height);

      c.save();
      c.strokeStyle = 'rgba(24, 12, 4, 0.25)';
      c.lineWidth = 1.2;
      for (let f = 1; f <= 3; f++) {
        const fx = px + (width * f) / 4;
        c.beginPath();
        c.moveTo(fx, topY + 6);
        c.lineTo(fx, topY + height - 6);
        c.stroke();
      }
      c.restore();

      c.fillStyle = pal.pillarCap;
      c.beginPath();
      c.moveTo(px - 8, topY - 8);
      c.lineTo(px + width + 8, topY - 8);
      c.lineTo(px + width + 2, topY + 6);
      c.lineTo(px - 2, topY + 6);
      c.closePath();
      c.fill();
      c.fillRect(px - 10, topY - 14, width + 20, 7);

      c.fillStyle = pal.pillarCap;
      c.fillRect(px - 6, topY + height - 8, width + 12, 8);
      c.fillStyle = pal.pylon;
      c.fillRect(px - 10, topY + height, width + 20, 7);
    };

    c.fillStyle = pal.pylonCornice;
    c.fillRect(216, 412, 160, 14);
    c.fillRect(904, 412, 160, 14);
    c.fillStyle = 'rgba(255, 228, 162, 0.18)';
    c.fillRect(216, 412, 160, 3);
    c.fillRect(904, 412, 160, 3);

    drawPillar(228, 434, 147, 36);
    drawPillar(328, 434, 147, 36);
    drawPillar(916, 434, 147, 36);
    drawPillar(1016, 434, 147, 36);

    c.fillStyle = pal.pylon;
    c.fillRect(264, 548, 64, 40);
    c.fillRect(952, 548, 64, 40);

    // Distant back terrace plinth behind the oval sunwell pool.
    c.fillStyle = pal.pylon;
    c.fillRect(508, 568, 264, 20);
    c.fillStyle = pal.pylonCornice;
    c.fillRect(538, 550, 204, 18);
    c.fillStyle = pal.pillarCap;
    c.fillRect(574, 536, 132, 14);

    // Render all four sandstone obelisks symmetrically framing the temple.
    for (const ob of OBELISKS) {
      renderObelisk(c, ob, pal, theme);
    }
  }

  function renderStaticArtworkTo(targetCtx, pal, theme) {
    renderStaticDunes(targetCtx, pal, theme);
    renderPerspectiveStoneFloor(targetCtx, pal, theme);
    renderStaticTemple(targetCtx, pal, theme);
    renderOvalSunwellPool(targetCtx, pal, theme);
  }

  function ensureStaticCache(pal, theme) {
    if (staticCache.canvas && staticCache.theme === theme) {
      return true;
    }
    try {
      if (!staticCache.canvas && document.createElement) {
        const off = document.createElement('canvas');
        off.width = CANVAS_WIDTH;
        off.height = CANVAS_HEIGHT;
        const offCtx = off.getContext ? off.getContext('2d') : null;
        if (!offCtx) return false;
        staticCache.canvas = off;
        staticCache.ctx = offCtx;
      }
      if (!staticCache.canvas || !staticCache.ctx) return false;

      staticCache.ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      renderStaticArtworkTo(staticCache.ctx, pal, theme);
      staticCache.theme = theme;
      staticCache.rebuilds += 1;
      return true;
    } catch (_) {
      return false;
    }
  }

  function drawStaticLayer(pal, theme) {
    if (ensureStaticCache(pal, theme) && ctx.drawImage) {
      ctx.drawImage(staticCache.canvas, 0, 0);
    } else {
      renderStaticArtworkTo(ctx, pal, theme);
    }
  }

  function drawDynamicTempleAndPool(sunX, crystalGlow) {
    const t = state.menuElapsed + state.runtime.timeElapsed;
    const { cx, cy, waterRx, waterRy } = SUNWELL_POOL;

    // Moving sun spill across the perspective courtyard stones.
    const sunSpill = ctx.createRadialGradient(sunX * 0.5 + 320, 594, 18, sunX * 0.5 + 320, 620, 340);
    sunSpill.addColorStop(0, 'rgba(255, 214, 132, 0.14)');
    sunSpill.addColorStop(1, 'rgba(255, 214, 132, 0)');
    ctx.fillStyle = sunSpill;
    ctx.fillRect(0, 588, CANVAS_WIDTH, CANVAS_HEIGHT - 588);

    // Sunward rim highlights on pylons & obelisk pyramidion glint.
    ctx.save();
    for (const [x, mirrorDir] of [[16, 1], [CANVAS_WIDTH - 16, -1]]) {
      const topLeftX = mirrorDir > 0 ? x + 26 : x - 152;
      const facingSun = (mirrorDir > 0 && sunX > 180) || (mirrorDir < 0 && sunX < 1100);
      if (facingSun) {
        ctx.strokeStyle = 'rgba(255, 224, 152, 0.28)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + 152 * mirrorDir, 326);
        ctx.lineTo(x + 178 * mirrorDir, 588);
        ctx.stroke();
      }
      const emblemX = topLeftX + 63;
      const emblemY = 374;
      ctx.strokeStyle = `rgba(255, 228, 158, ${0.28 + crystalGlow * 0.48})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(emblemX, emblemY, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(emblemX - 24, emblemY);
      ctx.lineTo(emblemX - 13, emblemY);
      ctx.moveTo(emblemX + 13, emblemY);
      ctx.lineTo(emblemX + 24, emblemY);
      ctx.stroke();
    }

    // Subtle sunlit shimmer & awakened glow on the 4 obelisk caps.
    for (const ob of OBELISKS) {
      const tipY = ob.baseY - ob.height - 26;
      if (crystalGlow > 0.1) {
        const capGlow = ctx.createRadialGradient(ob.x, tipY + 6, 1, ob.x, tipY + 6, 18 + crystalGlow * 16);
        capGlow.addColorStop(0, `rgba(255, 238, 178, ${0.25 + crystalGlow * 0.45})`);
        capGlow.addColorStop(1, 'rgba(255, 238, 178, 0)');
        ctx.fillStyle = capGlow;
        ctx.beginPath();
        ctx.arc(ob.x, tipY + 6, 18 + crystalGlow * 16, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Animated water ripples & crystal reflection inside the oval sunwell pool.
    ctx.save();
    if (crystalGlow > 0.02) {
      const waterAura = ctx.createRadialGradient(cx, cy, 10, cx, cy, waterRx * (0.95 + crystalGlow * 0.25));
      waterAura.addColorStop(0, `rgba(255, 240, 176, ${0.22 + crystalGlow * 0.52})`);
      waterAura.addColorStop(0.55, `rgba(124, 230, 215, ${0.14 + crystalGlow * 0.34})`);
      waterAura.addColorStop(1, 'rgba(124, 230, 215, 0)');
      ctx.fillStyle = waterAura;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 1, waterRx - 2, waterRy - 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < 3; i++) {
      const p = (t * 0.28 + i * 0.33) % 1;
      const rx = 44 + p * (waterRx - 52);
      const ry = 13 + p * (waterRy - 16);
      const a = (1 - p) * (0.24 + crystalGlow * 0.34);
      ctx.strokeStyle = `rgba(166, 245, 238, ${a})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle shimmering horizontal sunlight reflection streaks across the water.
    ctx.strokeStyle = `rgba(255, 244, 198, ${0.18 + crystalGlow * 0.32})`;
    ctx.lineWidth = 1.3;
    for (let s = 0; s < 5; s++) {
      const sy = cy - 22 + s * 11;
      const halfSpan = 28 + Math.sin(t * 2.1 + s * 1.4) * 16 + crystalGlow * 22;
      const shiftX = (sunX - cx) * 0.08 + Math.cos(t * 1.5 + s) * 12;
      ctx.beginPath();
      ctx.moveTo(cx + shiftX - halfSpan, sy);
      ctx.lineTo(cx + shiftX + halfSpan, sy);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHeartCrystal(charge, glyphs = [], awakenedCount = 0) {
    const cx = 640;
    const cy = 626;
    const t = state.menuElapsed + state.runtime.timeElapsed;
    const pulse = 1 + Math.sin(t * (2.2 + charge * 3)) * (0.04 + charge * 0.05);
    const total = glyphs.length || 1;
    const wakeRatio = state.mode === STATES.MENU ? charge : clamp(awakenedCount / total, 0, 1);
    const brilliance = clamp(charge * 0.65 + wakeRatio * 0.35, 0, 1);

    ctx.save();

    // Flowing light filaments from each awakened glyphstone into the Heart Crystal.
    if (state.mode !== STATES.MENU) {
      for (const g of glyphs) {
        if (!g.awakened) continue;
        const ctrlX = (g.x + cx) * 0.5;
        const ctrlY = Math.min(g.y, cy) - 48;

        ctx.save();
        ctx.strokeStyle = 'rgba(124, 230, 215, 0.28)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(g.x, g.y);
        ctx.quadraticCurveTo(ctrlX, ctrlY, cx, cy - 12);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 244, 194, 0.78)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(g.x, g.y);
        ctx.quadraticCurveTo(ctrlX, ctrlY, cx, cy - 12);
        ctx.stroke();

        // Traveling spark bead along the tether curve.
        const bt = (t * 0.65 + g.index * 0.29) % 1;
        const omt = 1 - bt;
        const bx = omt * omt * g.x + 2 * omt * bt * ctrlX + bt * bt * cx;
        const by = omt * omt * g.y + 2 * omt * bt * ctrlY + bt * bt * (cy - 12);
        ctx.fillStyle = '#fff9d6';
        ctx.beginPath();
        ctx.arc(bx, by, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Rising vertical sunwell beacon beam when glyphs awaken.
    if (brilliance > 0.12) {
      const beamW = 24 + brilliance * 56;
      const beaconGrad = ctx.createLinearGradient(0, cy - 280 - brilliance * 220, 0, cy + 20);
      beaconGrad.addColorStop(0, 'rgba(255, 246, 200, 0)');
      beaconGrad.addColorStop(0.55, `rgba(124, 230, 215, ${0.08 + brilliance * 0.18})`);
      beaconGrad.addColorStop(1, `rgba(255, 232, 152, ${0.18 + brilliance * 0.36})`);
      ctx.fillStyle = beaconGrad;
      ctx.fillRect(cx - beamW / 2, cy - 280 - brilliance * 220, beamW, 300 + brilliance * 220);
    }

    // Expanding radial crystal aura.
    const glowR = (34 + brilliance * 86) * pulse;
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, glowR);
    glow.addColorStop(0, `rgba(255, 248, 210, ${0.26 + brilliance * 0.72})`);
    glow.addColorStop(0.45, `rgba(124, 230, 215, ${0.12 + brilliance * 0.42})`);
    glow.addColorStop(0.75, `rgba(223, 162, 71, ${0.06 + brilliance * 0.24})`);
    glow.addColorStop(1, 'rgba(223, 162, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Faceted outer diamond crystal.
    ctx.beginPath();
    ctx.moveTo(cx, cy - 32);
    ctx.lineTo(cx + 24, cy);
    ctx.lineTo(cx, cy + 32);
    ctx.lineTo(cx - 24, cy);
    ctx.closePath();
    ctx.fillStyle = brilliance >= 0.98 ? '#fffbe0' : '#2a373f';
    ctx.fill();

    // Clipped internal charging gradient fill.
    if (charge > 0) {
      ctx.save();
      ctx.clip();
      const fillTop = cy + 32 - charge * 64;
      const grad = ctx.createLinearGradient(0, fillTop, 0, cy + 32);
      grad.addColorStop(0, '#fffbe0');
      grad.addColorStop(0.45, '#7ce6d7');
      grad.addColorStop(1, '#dfa247');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - 26, fillTop, 52, 68);
      ctx.restore();
    }

    // Internal crystal facets for gem depth.
    ctx.strokeStyle = `rgba(255, 246, 208, ${0.32 + brilliance * 0.58})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 32);
    ctx.lineTo(cx - 8, cy);
    ctx.lineTo(cx, cy + 32);
    ctx.moveTo(cx, cy - 32);
    ctx.lineTo(cx + 8, cy);
    ctx.lineTo(cx, cy + 32);
    ctx.moveTo(cx - 24, cy);
    ctx.lineTo(cx + 24, cy);
    ctx.stroke();

    // Outer crystal rim.
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = brilliance > 0.4 ? '#fff3c4' : '#e8c47a';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 32);
    ctx.lineTo(cx + 24, cy);
    ctx.lineTo(cx, cy + 32);
    ctx.lineTo(cx - 24, cy);
    ctx.closePath();
    ctx.stroke();

    // Rising sacred ember motes as the crystal brightens.
    const moteCount = Math.floor(brilliance * 14);
    for (let i = 0; i < moteCount; i++) {
      const life = (t * (0.45 + (i % 3) * 0.14) + i * 0.17) % 1;
      const mx = cx + Math.sin(i * 3.1 + t * 1.4) * (16 + life * 34);
      const my = cy - 10 - life * (75 + brilliance * 65);
      const ma = (1 - life) * (0.4 + brilliance * 0.55);
      ctx.fillStyle = i % 2 === 0 ? `rgba(255, 242, 184, ${ma})` : `rgba(124, 230, 215, ${ma})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1.8 + (1 - life) * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawClouds(rt) {
    if (rt.charms.skyWard.active) {
      // Clouds are cleared while Sky Ward's blue dome is active.
      return;
    }
    const surge = rt.cloudState && rt.cloudState.blockTimer > 0;
    for (const c of rt.clouds) {
      ctx.save();
      ctx.fillStyle = surge ? 'rgba(20, 16, 28, 0.88)' : 'rgba(34, 26, 38, 0.72)';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.rx * (surge ? 1.35 : 1), c.ry * (surge ? 1.25 : 1), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = surge ? 'rgba(42, 32, 52, 0.76)' : 'rgba(64, 48, 62, 0.56)';
      ctx.beginPath();
      ctx.ellipse(c.x - c.rx * 0.28, c.y - 10, c.rx * 0.55, c.ry * 0.72, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + c.rx * 0.26, c.y - 6, c.rx * 0.5, c.ry * 0.66, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Dark storm cloud bank sweeping across sun-to-mirror path during 2.6s cloud block.
    if (surge) {
      ctx.save();
      ctx.fillStyle = 'rgba(14, 12, 22, 0.68)';
      ctx.beginPath();
      ctx.ellipse(rt.sun.x, rt.sun.y + 42, 260, 56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawSkyWardDome(rt) {
    const sw = rt.charms.skyWard;
    if (!sw || !sw.active) return;

    const t = state.menuElapsed + rt.timeElapsed;
    const cx = CANVAS_WIDTH * 0.5;
    const cy = 626;
    const rx = 590;
    const ry = 430;
    const pulse = 0.88 + Math.sin(t * 3.4) * 0.12;

    ctx.save();

    // Soft sky-blue dome interior wash over the temple.
    const domeGrad = ctx.createRadialGradient(cx, cy - 160, 80, cx, cy, rx);
    domeGrad.addColorStop(0.0, 'rgba(110, 205, 255, 0.03)');
    domeGrad.addColorStop(0.68, 'rgba(72, 168, 255, 0.10)');
    domeGrad.addColorStop(1.0, 'rgba(96, 198, 255, 0.26)');
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();

    // Subtle glowing blue meridian ribs.
    ctx.strokeStyle = `rgba(130, 215, 255, ${0.18 * pulse})`;
    ctx.lineWidth = 1.4;
    for (const frac of [0.38, 0.68]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * frac, ry, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    }

    // Crisp outer sky-blue dome rim.
    ctx.strokeStyle = `rgba(112, 212, 255, ${0.84 * pulse})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(205, 242, 255, 0.52)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 5, ry - 4, 0, Math.PI, Math.PI * 2);
    ctx.stroke();

    // Warded feedback pill at dome crest.
    const pillW = 240;
    const px = cx - pillW / 2;
    const py = 74;
    ctx.fillStyle = 'rgba(14, 42, 74, 0.86)';
    ctx.strokeStyle = '#70d2ff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(px, py, pillW, 26, 13) : ctx.rect(px, py, pillW, 26);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 12px "Barlow", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#cdeeff';
    ctx.fillText(`WARDED · SKY WARD ${sw.remaining.toFixed(1)}s`, cx, py + 13.5);

    ctx.restore();
  }

  function drawWindDust(rt) {
    if (!rt.dust.length) return;
    const ward = rt.charms.skyWard.active;
    const boost = clamp(rt.wind.current * 2.8, 0.25, 1.35);

    ctx.save();
    ctx.lineCap = 'round';
    for (const p of rt.dust) {
      const a = p.alpha * boost * (ward ? 0.24 : 1);
      ctx.globalAlpha = clamp(a, 0.04, 0.85);
      // Fast wind-driven sand streak.
      ctx.strokeStyle = ward ? 'rgba(180, 232, 224, 0.45)' : 'rgba(246, 206, 128, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.len * (0.9 + boost * 0.5), p.y + 3);
      ctx.stroke();

      // Sand particle grain at leading tip.
      ctx.fillStyle = ward ? '#b8f2ea' : '#ffe39e';
      ctx.beginPath();
      ctx.arc(p.x + p.len * (0.9 + boost * 0.5), p.y + 3, p.size || 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHaboobHazeAndWarning(rt) {
    // Warm sandy haze layer across the temple during haboob winds.
    if (rt.wind.hazeAlpha > 0.01) {
      ctx.save();
      const hazeGrad = ctx.createLinearGradient(0, 120, CANVAS_WIDTH, CANVAS_HEIGHT);
      hazeGrad.addColorStop(0, `rgba(216, 152, 74, ${rt.wind.hazeAlpha * 0.45})`);
      hazeGrad.addColorStop(0.55, `rgba(228, 168, 86, ${rt.wind.hazeAlpha * 0.78})`);
      hazeGrad.addColorStop(1, `rgba(176, 108, 42, ${rt.wind.hazeAlpha})`);
      ctx.fillStyle = hazeGrad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.restore();
    }

    const level = LEVELS[rt.chapterIndex];
    const messages = [];

    // Chapter 1 beginner tip until all glyphs are awake.
    if (level.id === 1 && rt.awakenedCount < rt.glyphs.length) {
      messages.push({
        text: 'TIP: Click a mirror or press 1/2, then drag or use A/D (Shift: 6°) to wake both glyphstones',
        bg: 'rgba(34, 22, 12, 0.84)',
        border: '#f0c66e',
        color: '#fff1c9',
        w: 620
      });
    }

    // Low time warning when <= 12s remain.
    if (rt.timeLeft <= 12 && rt.timeLeft > 0) {
      const targetWord = level.eclipse.enabled ? 'ECLIPSE' : 'SUNSET';
      messages.push({
        text: `LOW TIME! ${rt.timeLeft.toFixed(1)}s UNTIL ${targetWord}`,
        bg: 'rgba(104, 28, 18, 0.90)',
        border: '#ff8a6b',
        color: '#ffe0d4',
        w: 310
      });
    }

    // Haboob 4-second advance warning or active gust badge.
    if (rt.wind.warningActive || rt.wind.gustTimer > 0) {
      const shielded = rt.charms.skyWard.active;
      const isGust = rt.wind.gustTimer > 0;
      messages.push({
        text: isGust
          ? (shielded ? 'HABOOB GUST · SHIELDED BY SKY WARD' : 'HABOOB GUST! MIRRORS DEFLECTED')
          : (shielded
            ? `HABOOB IN ${rt.wind.warningRemaining.toFixed(1)}s · SKY WARD ACTIVE`
            : `HABOOB IN ${rt.wind.warningRemaining.toFixed(1)}s · PRESS [E] SKY WARD`),
        bg: isGust
          ? (shielded ? 'rgba(18, 62, 62, 0.86)' : 'rgba(92, 34, 16, 0.88)')
          : (shielded ? 'rgba(18, 56, 56, 0.82)' : 'rgba(66, 36, 12, 0.86)'),
        border: shielded ? '#7ce6d7' : '#ffbd69',
        color: shielded ? '#c6fff6' : '#ffe6a8',
        w: 370
      });
    }

    // Cloud messages in Chapter 5: warning, active beam-block, or Sky Ward cleared.
    const cs = rt.cloudState;
    if (cs && cs.enabled) {
      if (rt.charms.skyWard.active) {
        messages.push({
          text: `CLOUDS CLEARED BY SKY WARD (${rt.charms.skyWard.remaining.toFixed(1)}s)`,
          bg: 'rgba(14, 48, 72, 0.86)',
          border: '#70d2ff',
          color: '#cdeeff',
          w: 360
        });
      } else if (cs.warningActive || cs.blockTimer > 0) {
        const blocking = cs.blockTimer > 0;
        messages.push({
          text: blocking
            ? `DARK CLOUDS BLOCKING BEAMS (${cs.blockTimer.toFixed(1)}s) · [E] SKY WARD`
            : `DARK CLOUDS IN ${cs.warningRemaining.toFixed(1)}s · PRESS [E] SKY WARD`,
          bg: blocking ? 'rgba(22, 16, 36, 0.90)' : 'rgba(28, 22, 44, 0.84)',
          border: blocking ? '#ff8b7b' : '#a8b8ff',
          color: blocking ? '#ffd0c8' : '#dde4ff',
          w: 400
        });
      }
    }

    // Render stacked message pills cleanly below the HUD bar (starting at y=106 if Sky Ward dome badge is visible, else y=76).
    let y = rt.charms.skyWard.active ? 108 : 76;
    ctx.save();
    ctx.font = '700 12px "Barlow", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const m of messages) {
      const px = CANVAS_WIDTH * 0.5 - m.w / 2;
      ctx.fillStyle = m.bg;
      ctx.strokeStyle = m.border;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(px, y, m.w, 26, 13) : ctx.rect(px, y, m.w, 26);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = m.color;
      ctx.fillText(m.text, CANVAS_WIDTH * 0.5, y + 13.5);
      y += 32;
    }
    ctx.restore();
  }

  function drawSolarArcGuide(rt) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 228, 152, 0.16)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 9]);
    ctx.beginPath();
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const p = i / steps;
      const x = 120 + 1040 * p;
      const y = 340 - 250 * Math.sin(Math.PI * p);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Faint horizon anchor ticks at dawn (p=0) and sunset (p=1).
    ctx.fillStyle = 'rgba(255, 224, 148, 0.28)';
    ctx.beginPath();
    ctx.arc(120, 340, 3.5, 0, Math.PI * 2);
    ctx.arc(1160, 340, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBeam(x1, y1, x2, y2, intensity, isReflected) {
    const t = state.menuElapsed + state.runtime.timeElapsed;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;

    ctx.save();
    ctx.lineCap = 'round';
    const power = clamp(intensity, 0.14, 1);

    if (isReflected) {
      // Wide warm amber outer bloom.
      ctx.globalAlpha = power * 0.22;
      ctx.strokeStyle = '#e89d32';
      ctx.lineWidth = 28;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Golden luminous halo.
      ctx.globalAlpha = power * 0.44;
      ctx.strokeStyle = '#ffe082';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Bright cream inner shaft.
      ctx.globalAlpha = power * 0.88;
      ctx.strokeStyle = '#fff3b8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Incandescent white-gold center filament.
      ctx.globalAlpha = power;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Animated traveling light motes gliding along the outgoing beam.
      const moteCount = Math.max(2, Math.min(6, Math.floor(len / 110)));
      for (let i = 0; i < moteCount; i++) {
        const p = (t * 0.9 + i / moteCount) % 1;
        const mx = x1 + dx * p;
        const my = y1 + dy * p;
        ctx.globalAlpha = power * 0.72 * Math.sin(p * Math.PI);
        ctx.fillStyle = '#fffce0';
        ctx.beginPath();
        ctx.arc(mx, my, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Soft incoming volumetric sunlight shaft.
      const grad = ctx.createLinearGradient(x1, y1, x2, y2);
      grad.addColorStop(0.0, `rgba(255, 246, 200, ${0.42 * power})`);
      grad.addColorStop(0.65, `rgba(255, 224, 138, ${0.22 * power})`);
      grad.addColorStop(1.0, `rgba(255, 232, 158, ${0.34 * power})`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.globalAlpha = power * 0.56;
      ctx.strokeStyle = '#ffe99e';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.globalAlpha = power * 0.85;
      ctx.strokeStyle = '#fff9d9';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawGlyphstone(g) {
    ctx.save();
    const r = g.radius; // 36px carved stone medallion

    // Radiant halo when lit or awakened.
    const frac = clamp(g.charge / GLYPH_CHARGE_MAX, 0, 1);
    if (g.lit || g.awakened) {
      const haloR = r * (g.awakened ? 2.45 : 2.1) + (g.wakeFlash || 0) * 34;
      const halo = ctx.createRadialGradient(g.x, g.y, r * 0.32, g.x, g.y, haloR);
      halo.addColorStop(0, g.awakened ? `rgba(255, 240, 152, ${0.84 + (g.wakeFlash || 0) * 0.16})` : 'rgba(124, 230, 215, 0.62)');
      halo.addColorStop(0.55, g.awakened ? 'rgba(223, 162, 52, 0.34)' : 'rgba(124, 230, 215, 0.18)');
      halo.addColorStop(1, 'rgba(223, 162, 52, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(g.x, g.y, haloR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wake flash ring blooming outward right after hitting 100%.
    if (g.wakeFlash > 0.02) {
      ctx.strokeStyle = `rgba(255, 248, 200, ${g.wakeFlash * 0.9})`;
      ctx.lineWidth = 4 * g.wakeFlash;
      ctx.beginPath();
      ctx.arc(g.x, g.y, r + 10 + (1 - g.wakeFlash) * 48, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Drop shadow grounding the stone visually.
    ctx.fillStyle = 'rgba(18, 10, 4, 0.42)';
    ctx.beginPath();
    ctx.arc(g.x + 2, g.y + 4, r + 1, 0, Math.PI * 2);
    ctx.fill();

    // Outer chiseled octagonal carved stone body (turns radiant gold at 100%).
    const stoneGrad = ctx.createRadialGradient(g.x - 10, g.y - 12, 4, g.x, g.y, r);
    if (g.awakened) {
      stoneGrad.addColorStop(0, '#ffe894');
      stoneGrad.addColorStop(0.55, '#d99e36');
      stoneGrad.addColorStop(1, '#8c5616');
    } else {
      stoneGrad.addColorStop(0, '#714d2c');
      stoneGrad.addColorStop(0.68, '#4a3019');
      stoneGrad.addColorStop(1, '#28180c');
    }
    ctx.fillStyle = stoneGrad;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12 + Math.PI / 12;
      const notch = i % 3 === 0 ? r - 2 : r;
      const px = g.x + Math.cos(a) * notch;
      const py = g.y + Math.sin(a) * notch;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Beveled stone outer rim.
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = g.awakened ? '#ffe89c' : g.lit ? '#7ce6d7' : '#b78a52';
    ctx.stroke();

    // Recessed inner circular carved tablet.
    const innerR = r - 7;
    ctx.fillStyle = g.awakened ? 'rgba(255, 224, 140, 0.20)' : 'rgba(22, 12, 6, 0.42)';
    ctx.beginPath();
    ctx.arc(g.x, g.y, innerR, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = g.awakened ? 'rgba(255, 238, 178, 0.72)' : 'rgba(246, 213, 152, 0.28)';
    ctx.stroke();

    // 12 carved perimeter rune ticks around the outer charge track.
    ctx.save();
    ctx.strokeStyle = g.awakened ? 'rgba(255, 240, 180, 0.65)' : 'rgba(246, 213, 152, 0.28)';
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      ctx.beginPath();
      ctx.moveTo(g.x + Math.cos(a) * (r + 1), g.y + Math.sin(a) * (r + 1));
      ctx.lineTo(g.x + Math.cos(a) * (r + 4.5), g.y + Math.sin(a) * (r + 4.5));
      ctx.stroke();
    }
    ctx.restore();

    // Background charge track ring.
    ctx.strokeStyle = 'rgba(24, 14, 8, 0.48)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(g.x, g.y, r + 6.5, 0, Math.PI * 2);
    ctx.stroke();

    // Radial charging ring (teal -> warm amber -> radiant gold at 100%).
    if (frac > 0) {
      ctx.strokeStyle = g.awakened ? '#ffe878' : frac >= 0.65 ? '#ffd46e' : '#7ce6d7';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(g.x, g.y, r + 6.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
      ctx.stroke();
    }

    // Distinct carved ancient symbol inside the radius-36 medallion.
    const symColor = g.awakened ? '#fffce0' : g.lit ? '#cafff6' : 'rgba(246, 213, 152, 0.76)';
    ctx.strokeStyle = symColor;
    ctx.fillStyle = symColor;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();

    if (g.symbol === 'sun') {
      // Solar disc with 8 radiating rays.
      ctx.arc(g.x, g.y, 7.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.moveTo(g.x + Math.cos(a) * 11.5, g.y + Math.sin(a) * 11.5);
        ctx.lineTo(g.x + Math.cos(a) * 17.5, g.y + Math.sin(a) * 17.5);
      }
      ctx.stroke();
    } else if (g.symbol === 'eye') {
      // Eye of Ra / Horus glyph.
      ctx.moveTo(g.x - 16, g.y - 1);
      ctx.quadraticCurveTo(g.x, g.y - 14, g.x + 16, g.y - 1);
      ctx.quadraticCurveTo(g.x, g.y + 11, g.x - 16, g.y - 1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(g.x, g.y - 1, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(g.x - 2, g.y + 7);
      ctx.lineTo(g.x - 5, g.y + 16);
      ctx.moveTo(g.x + 6, g.y + 6);
      ctx.quadraticCurveTo(g.x + 11, g.y + 12, g.x + 14, g.y + 15);
      ctx.stroke();
    } else if (g.symbol === 'diamond') {
      // Nested sacred solar diamond.
      ctx.moveTo(g.x, g.y - 16);
      ctx.lineTo(g.x + 14, g.y);
      ctx.lineTo(g.x, g.y + 16);
      ctx.lineTo(g.x - 14, g.y);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(g.x, g.y - 7);
      ctx.lineTo(g.x + 6, g.y);
      ctx.lineTo(g.x, g.y + 7);
      ctx.lineTo(g.x - 6, g.y);
      ctx.closePath();
      ctx.fill();
    } else if (g.symbol === 'lotus') {
      // Symmetrical desert lotus blossom.
      ctx.moveTo(g.x, g.y - 15);
      ctx.quadraticCurveTo(g.x + 9, g.y - 4, g.x, g.y + 12);
      ctx.quadraticCurveTo(g.x - 9, g.y - 4, g.x, g.y - 15);
      ctx.moveTo(g.x, g.y + 12);
      ctx.quadraticCurveTo(g.x - 15, g.y + 2, g.x - 15, g.y - 8);
      ctx.quadraticCurveTo(g.x - 6, g.y - 2, g.x, g.y + 12);
      ctx.moveTo(g.x, g.y + 12);
      ctx.quadraticCurveTo(g.x + 15, g.y + 2, g.x + 15, g.y - 8);
      ctx.quadraticCurveTo(g.x + 6, g.y - 2, g.x, g.y + 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(g.x - 11, g.y + 15);
      ctx.lineTo(g.x + 11, g.y + 15);
      ctx.stroke();
    } else {
      // Classic Ankh glyph.
      ctx.ellipse(g.x, g.y - 8, 6, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(g.x, g.y);
      ctx.lineTo(g.x, g.y + 17);
      ctx.moveTo(g.x - 11, g.y + 4);
      ctx.lineTo(g.x + 11, g.y + 4);
      ctx.stroke();
    }

    // Compact live percentage pill below the glyphstone.
    const pctText = `${Math.round(g.charge)}%`;
    const pillW = g.awakened ? 46 : g.litBeams > 1 ? 56 : 42;
    const pillY = g.y + r + 19;
    ctx.fillStyle = g.awakened ? 'rgba(92, 58, 14, 0.88)' : 'rgba(22, 13, 7, 0.78)';
    ctx.strokeStyle = g.awakened ? '#ffe68c' : g.lit ? '#7ce6d7' : 'rgba(246, 213, 152, 0.34)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(g.x - pillW / 2, pillY - 9, pillW, 18, 9) : ctx.rect(g.x - pillW / 2, pillY - 9, pillW, 18);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 11px "Barlow", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = g.awakened ? '#fff4b8' : g.lit ? '#d2fff8' : '#f3dcb0';
    ctx.fillText(g.litBeams > 1 && !g.awakened ? `${pctText} ×${g.litBeams}` : pctText, g.x, pillY + 0.5);

    // Sun Lock tracking indicator around the locked glyphstone.
    const sl = state.runtime.charms.sunLock;
    if (sl && sl.active && sl.trackedGlyphIndex === g.index) {
      const t = state.menuElapsed + state.runtime.timeElapsed;
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(t * 1.1);
      ctx.strokeStyle = '#ffe588';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.save();
      ctx.font = '700 10px "Barlow", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const tagY = g.y - r - 18;
      ctx.fillStyle = 'rgba(40, 24, 8, 0.88)';
      ctx.strokeStyle = '#ffe588';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(g.x - 42, tagY - 9, 84, 18, 9) : ctx.rect(g.x - 42, tagY - 9, 84, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe99e';
      ctx.fillText(`LOCKED ${sl.remaining.toFixed(1)}s`, g.x, tagY + 0.5);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawMirror(m, selected, pal) {
    const baseY = m.y + MIRROR_PIVOT_HEIGHT; // Exact 78px stand pivot height above floor base.

    ctx.save();

    // Grounded elliptical cast shadow on the perspective courtyard floor.
    ctx.fillStyle = 'rgba(18, 10, 4, 0.44)';
    ctx.beginPath();
    ctx.ellipse(m.x, baseY + 3, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Selection halo on floor beneath active mirror stand.
    if (selected) {
      ctx.strokeStyle = 'rgba(255, 230, 163, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(m.x, baseY + 2, 40, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Stepped carved sandstone pedestal base anchored at floor level (baseY).
    ctx.fillStyle = pal.pylon;
    ctx.fillRect(m.x - 28, baseY - 12, 56, 12);
    ctx.fillStyle = pal.pylonCornice;
    ctx.fillRect(m.x - 22, baseY - 22, 44, 10);
    ctx.fillStyle = 'rgba(255, 228, 164, 0.24)';
    ctx.fillRect(m.x - 22, baseY - 22, 44, 2);

    // Fluted bronze/sandstone heliostat stand shaft rising to the 78px pivot height.
    const shaftGrad = ctx.createLinearGradient(m.x - 9, 0, m.x + 9, 0);
    shaftGrad.addColorStop(0, '#462a13');
    shaftGrad.addColorStop(0.42, '#a36e34');
    shaftGrad.addColorStop(0.65, '#c9934c');
    shaftGrad.addColorStop(1, '#3b220f');
    ctx.fillStyle = shaftGrad;
    ctx.fillRect(m.x - 8, m.y + 10, 16, MIRROR_PIVOT_HEIGHT - 32);

    // Brass collar band mid-shaft.
    ctx.fillStyle = '#d9a44a';
    ctx.fillRect(m.x - 10, baseY - 40, 20, 4);

    // Forked bronze gimbal yoke cradling the mirror pivot.
    ctx.strokeStyle = selected ? '#ffe6a3' : '#b8833c';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(m.x, m.y + 2, 16, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();

    // Warded blue shield ring on each mirror when Sky Ward is active.
    if (state.mode === STATES.PLAY && state.runtime.charms.skyWard.active) {
      ctx.strokeStyle = 'rgba(112, 212, 255, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 36, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Pulsing selection ring + rotating dashed halo + touch hit area ring on selected mirror.
    if (selected) {
      const t = state.menuElapsed + state.runtime.timeElapsed;
      const pulse = 1 + Math.sin(t * 4.2) * 0.04;

      // Subtle touch hit area ring (r = MIRROR_TOUCH_RADIUS = 68).
      if (state.runtime.isAiming) {
        ctx.save();
        ctx.strokeStyle = 'rgba(124, 230, 215, 0.24)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.arc(m.x, m.y, MIRROR_TOUCH_RADIUS, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Inner solid golden selection ring.
      ctx.strokeStyle = 'rgba(255, 230, 163, 0.88)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 44 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating dashed outer selection halo.
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(t * 0.65);
      ctx.strokeStyle = 'rgba(255, 240, 192, 0.58)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, 53, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Mirror blade rotated perpendicular to its normal.
    ctx.save();
    const tangentAngle = m.normalAngle + Math.PI / 2;
    ctx.translate(m.x, m.y);
    ctx.rotate(tangentAngle);

    // Back bronze backing frame.
    ctx.fillStyle = '#5a3819';
    ctx.fillRect(-m.width / 2 - 2, -7, m.width + 4, 14);
    ctx.strokeStyle = selected ? '#ffe6a3' : '#c9934c';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-m.width / 2 - 2, -7, m.width + 4, 14);

    // Polished reflective heliostat glass face.
    const glassGrad = ctx.createLinearGradient(-m.width / 2, -3, m.width / 2, 3);
    glassGrad.addColorStop(0, '#9bd6db');
    glassGrad.addColorStop(0.5, selected ? '#fffbe2' : '#eefbff');
    glassGrad.addColorStop(1, '#8cc8d2');
    ctx.fillStyle = glassGrad;
    ctx.fillRect(-m.width / 2 + 3, -3.5, m.width - 6, 7);

    // Decorative brass end-caps.
    ctx.fillStyle = '#e8b85c';
    ctx.fillRect(-m.width / 2 - 4, -8, 6, 16);
    ctx.fillRect(m.width / 2 - 2, -8, 6, 16);
    ctx.restore();

    // Central brass pivot axle pin.
    ctx.fillStyle = selected ? '#fff6cf' : '#d9a44a';
    ctx.beginPath();
    ctx.arc(m.x, m.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b220f';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Physical mirror normal indicator on the selected mirror (bisects incoming & outgoing rays).
    if (selected) {
      const nx = Math.cos(m.normalAngle);
      const ny = Math.sin(m.normalAngle);
      ctx.save();
      ctx.strokeStyle = 'rgba(124, 230, 215, 0.72)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x + nx * 38, m.y + ny * 38);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#7ce6d7';
      ctx.beginPath();
      ctx.arc(m.x + nx * 38, m.y + ny * 38, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Index badge medallion on the pedestal face.
    const badgeY = baseY - 12;
    ctx.fillStyle = selected ? '#f2c46d' : '#3a2412';
    ctx.beginPath();
    ctx.arc(m.x, badgeY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffe59c';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '700 11px "Barlow", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = selected ? '#2a1809' : '#fdf1d6';
    ctx.fillText(String(m.index + 1), m.x, badgeY + 0.5);

    ctx.restore();
  }

  function drawSparks(rt) {
    if (!rt.sparks || !rt.sparks.length) return;
    ctx.save();
    for (const sp of rt.sparks) {
      const p = clamp(sp.life / sp.duration, 0, 1);
      const alpha = (1 - p) * 0.95;
      if (alpha <= 0.02) continue;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * (1 - p * 0.55), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawRipples(rt) {
    if (!rt.ripples || !rt.ripples.length) return;
    ctx.save();
    for (const rp of rt.ripples) {
      const p = clamp(rp.life / rp.duration, 0, 1);
      const alpha = (1 - p) * 0.78;
      if (alpha <= 0.01) continue;
      ctx.strokeStyle = rp.color === 'teal'
        ? `rgba(124, 230, 215, ${alpha})`
        : `rgba(255, 230, 152, ${alpha})`;
      ctx.lineWidth = 2.6 * (1 - p * 0.6);
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCrosshair(rt) {
    if (state.mode !== STATES.PLAY || state.paused || state.openPanel) return;
    const pt = rt.isAiming ? rt.aimTarget : rt.hoverPoint;
    if (!pt) return;

    const sel = rt.mirrors[rt.selectedMirrorIndex];
    const overGlyph = rt.glyphs.some(
      (g) => !g.awakened && Math.hypot(g.x - pt.x, g.y - pt.y) <= g.radius + 14
    );
    const color = overGlyph ? 'rgba(124, 230, 215, 0.94)' : 'rgba(255, 234, 168, 0.86)';

    ctx.save();
    // Subtle guide line from selected mirror while dragging.
    if (sel && rt.isAiming) {
      ctx.strokeStyle = overGlyph ? 'rgba(124, 230, 215, 0.34)' : 'rgba(255, 234, 168, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(sel.x, sel.y);
      ctx.lineTo(sel.x + Math.cos(sel.outAngle) * Math.hypot(pt.x - sel.x, pt.y - sel.y), sel.y + Math.sin(sel.outAngle) * Math.hypot(pt.x - sel.x, pt.y - sel.y));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Crisp circular crosshair reticle.
    const r = rt.isAiming ? 15 : 12;
    const arm = 7;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pt.x - r - arm, pt.y);
    ctx.lineTo(pt.x - r + 4, pt.y);
    ctx.moveTo(pt.x + r - 4, pt.y);
    ctx.lineTo(pt.x + r + arm, pt.y);
    ctx.moveTo(pt.x, pt.y - r - arm);
    ctx.lineTo(pt.x, pt.y - r + 4);
    ctx.moveTo(pt.x, pt.y + r - 4);
    ctx.lineTo(pt.x, pt.y + r + arm);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Compact degree readout beside crosshair when actively dragging.
    if (sel && rt.isAiming) {
      const deg = Math.round((sel.outAngle * 180) / Math.PI);
      ctx.font = '700 11px "Barlow", "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(24, 14, 8, 0.72)';
      ctx.fillRect(pt.x + 22, pt.y - 10, 44, 20);
      ctx.fillStyle = color;
      ctx.fillText(`${deg}°`, pt.x + 28, pt.y);
    }

    ctx.restore();
  }

  function drawPlayHUD(pal) {
    const rt = state.runtime;
    const level = LEVELS[rt.chapterIndex];
    const t = state.menuElapsed + rt.timeElapsed;
    const lowTime = rt.timeLeft <= 12;

    ctx.save();
    const boxY = 14;
    const boxH = 52;

    const drawCard = (x, w, accent) => {
      ctx.fillStyle = pal.hudBg;
      ctx.strokeStyle = accent || pal.hudBorder;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x, boxY, w, boxH, 9) : ctx.rect(x, boxY, w, boxH);
      ctx.fill();
      ctx.stroke();
    };

    // 1. Chapter card
    drawCard(24, 228);
    ctx.font = '700 10px "Barlow", "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = pal.hudMuted;
    ctx.fillText(`CHAPTER ${level.id} / ${LEVELS.length}`, 36, boxY + 16);
    ctx.font = '700 15px "Cinzel", Georgia, serif';
    ctx.fillStyle = pal.hudText;
    ctx.fillText(level.title.toUpperCase(), 36, boxY + 37);

    // 2. Awake count & glyph indicator dots
    drawCard(262, 160);
    ctx.font = '700 10px "Barlow", "Segoe UI", sans-serif';
    ctx.fillStyle = pal.hudMuted;
    ctx.fillText(`AWAKE · ${Math.round(rt.totalCharge * 100)}%`, 274, boxY + 16);
    ctx.font = '700 16px "Cinzel", Georgia, serif';
    ctx.fillStyle = pal.hudText;
    ctx.fillText(`${rt.awakenedCount} / ${rt.glyphs.length}`, 274, boxY + 37);

    for (let i = 0; i < rt.glyphs.length; i++) {
      const g = rt.glyphs[i];
      const dx = 356 + i * 16;
      const dy = boxY + 33;
      ctx.fillStyle = g.awakened ? '#ffe57f' : g.lit ? '#7ce6d7' : 'rgba(246, 213, 152, 0.24)';
      ctx.beginPath();
      ctx.arc(dx, dy, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Sunset / Eclipse timer bar + Par marker + Low-time warning
    const lowPulse = lowTime ? 0.65 + 0.35 * Math.sin(t * 7) : 0;
    const timerAccent = lowTime ? `rgba(255, 118, 92, ${0.65 + lowPulse * 0.35})` : pal.hudBorder;
    drawCard(432, 416, timerAccent);

    const modeLabel = level.eclipse.enabled ? 'ECLIPSE' : 'SUNSET';
    const withinPar = rt.timeElapsed <= level.parSeconds;
    ctx.font = '700 10px "Barlow", "Segoe UI", sans-serif';
    ctx.fillStyle = lowTime ? '#ff9f88' : pal.hudMuted;
    ctx.fillText(`${modeLabel} · ${rt.timeLeft.toFixed(1)}s`, 444, boxY + 16);

    if (lowTime) {
      ctx.fillStyle = `rgba(255, 126, 98, ${0.7 + lowPulse * 0.3})`;
      ctx.fillText('LOW TIME!', 582, boxY + 16);
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = withinPar ? '#ffe394' : pal.hudMuted;
    ctx.fillText(`PAR ${level.parSeconds}s`, 836, boxY + 16);
    ctx.textAlign = 'left';

    // Time progress bar & Par marker
    const barX = 444;
    const barY = boxY + 29;
    const barW = 392;
    const barH = 10;
    const remFrac = clamp(rt.timeLeft / Math.max(1, rt.duration), 0, 1);

    ctx.fillStyle = 'rgba(18, 11, 6, 0.56)';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(barX, barY, barW, barH, 5) : ctx.rect(barX, barY, barW, barH);
    ctx.fill();

    if (remFrac > 0) {
      const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      if (lowTime) {
        barGrad.addColorStop(0, '#ff7354');
        barGrad.addColorStop(1, '#ffb374');
      } else if (level.eclipse.enabled) {
        barGrad.addColorStop(0, '#9d7ce6');
        barGrad.addColorStop(1, '#ffd978');
      } else {
        barGrad.addColorStop(0, '#dfa247');
        barGrad.addColorStop(1, '#fff0b2');
      }
      ctx.fillStyle = barGrad;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(barX, barY, Math.max(6, barW * remFrac), barH, 5) : ctx.rect(barX, barY, Math.max(6, barW * remFrac), barH);
      ctx.fill();
    }

    // Par marker tick along the remaining-time bar
    const parFrac = clamp(1 - level.parSeconds / Math.max(1, rt.duration), 0, 1);
    const parX = barX + barW * parFrac;
    ctx.strokeStyle = withinPar ? '#fff7cf' : 'rgba(246, 213, 152, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(parX, barY - 3);
    ctx.lineTo(parX, barY + barH + 3);
    ctx.stroke();

    // 4. Q / E Charm Chips
    const drawCharmChip = (x, keyLabel, title, charm, activeColor) => {
      const chipAccent = !charm.available
        ? pal.hudBorder
        : charm.active
          ? activeColor
          : charm.usesLeft > 0
            ? 'rgba(246, 213, 152, 0.55)'
            : pal.hudBorder;
      drawCard(x, 194, chipAccent);

      // Key badge chip [Q] / [E]
      ctx.fillStyle = charm.active ? activeColor : 'rgba(246, 213, 152, 0.16)';
      ctx.strokeStyle = chipAccent;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x + 10, boxY + 12, 26, 28, 6) : ctx.rect(x + 10, boxY + 12, 26, 28);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 13px "Cinzel", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = charm.active ? '#1d1208' : pal.hudText;
      ctx.fillText(keyLabel, x + 23, boxY + 31);

      ctx.textAlign = 'left';
      ctx.font = '700 10px "Barlow", "Segoe UI", sans-serif';
      ctx.fillStyle = pal.hudMuted;
      ctx.fillText(title, x + 44, boxY + 17);

      const status = !charm.available
        ? 'LOCKED'
        : charm.active
          ? (keyLabel === 'Q'
            ? `G${charm.trackedGlyphIndex + 1} · ${charm.remaining.toFixed(1)}s`
            : `WARD · ${charm.remaining.toFixed(1)}s`)
          : charm.usesLeft > 0
            ? `READY (${charm.usesLeft})`
            : 'USED';
      ctx.font = '700 13px "Cinzel", Georgia, serif';
      ctx.fillStyle = charm.active ? activeColor : charm.usesLeft > 0 ? pal.hudText : pal.hudMuted;
      ctx.fillText(status, x + 44, boxY + 37);
    };

    drawCharmChip(858, 'Q', 'SUN LOCK', rt.charms.sunLock, '#ffe6a3');
    drawCharmChip(1062, 'E', 'SKY WARD', rt.charms.skyWard, '#70d2ff');

    ctx.restore();
  }

  function drawMenuOverlay(pal) {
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

    const level = LEVELS[state.selectedChapterIndex];
    ctx.font = '600 13px "Barlow", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = pal.rule;
    ctx.fillText(`Press Enter or Click Start · Chapter ${level.id}: ${level.title}`, centerX, titleY + 114);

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
    const rt = state.runtime;
    const level = LEVELS[rt.chapterIndex];

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (state.mode === STATES.MENU) {
      const sunProgress = 0.5 + Math.sin(state.menuElapsed * 0.16) * 0.32;
      const sunX = CANVAS_WIDTH * 0.5 + Math.sin(state.menuElapsed * 0.16) * 200;
      const sunY = 188 + Math.abs(Math.sin(state.menuElapsed * 0.16)) * 46;
      const cleared = LEVELS.filter((lvl) => {
        const rec = state.records.chapters[lvl.id];
        return rec && rec.completed;
      }).length;
      const menuCrystal = clamp(0.18 + (cleared / LEVELS.length) * 0.82, 0.18, 1);
      drawSky(pal, sunX, sunY, level.eclipse.enabled ? 0.55 : 0, sunProgress, level.skyPreset);
      drawStaticLayer(pal, state.theme);
      drawDynamicTempleAndPool(sunX, menuCrystal * 0.55);
      drawHeartCrystal(menuCrystal, [], 0);
      drawMenuOverlay(pal);
    } else {
      const finalVictory = state.mode === STATES.RESULT && rt.isFinalVictory;
      const crystalGlow = finalVictory
        ? 1
        : clamp(rt.heartCharge * 0.7 + (rt.awakenedCount / Math.max(1, rt.glyphs.length)) * 0.3, 0, 1);
      const shaking = !finalVictory && rt.wind.shakeTimer > 0 && !rt.charms.skyWard.active;
      const shakeMag = shaking ? rt.wind.shakeTimer * 8 : 0;
      const shakeX = shaking ? Math.sin(rt.timeElapsed * 55) * shakeMag : 0;
      const shakeY = shaking ? Math.cos(rt.timeElapsed * 68) * shakeMag * 0.65 : 0;

      ctx.save();
      if (shaking) {
        ctx.translate(shakeX, shakeY);
      }

      // On final Chapter 5 victory, eclipse lifts and golden sun restores the temple & pool.
      const skyPreset = finalVictory ? 'morning' : level.skyPreset;
      const eclipseFactor = finalVictory ? 0 : rt.sun.eclipseFactor;
      drawSky(pal, rt.sun.x, rt.sun.y, eclipseFactor, rt.sun.progress, skyPreset);
      drawSolarArcGuide(rt);
      drawStaticLayer(pal, state.theme);
      drawDynamicTempleAndPool(rt.sun.x, crystalGlow);

      // Incoming sunlight shafts & glowing physically reflected outgoing beams.
      for (const m of rt.mirrors) {
        drawBeam(rt.sun.x, rt.sun.y, m.x, m.y, m.sunIntensity, false);
        if (m.hitPoint) {
          drawBeam(m.x, m.y, m.hitPoint.x, m.hitPoint.y, m.sunIntensity, true);

          // Mirror surface catch glint where sunlight reflects.
          ctx.save();
          const glint = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, 20);
          glint.addColorStop(0, `rgba(255, 252, 224, ${0.78 * m.sunIntensity})`);
          glint.addColorStop(1, 'rgba(255, 214, 118, 0)');
          ctx.fillStyle = glint;
          ctx.beginPath();
          ctx.arc(m.x, m.y, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          if (m.hitGlyphIndex >= 0) {
            ctx.save();
            const flare = ctx.createRadialGradient(m.hitPoint.x, m.hitPoint.y, 2, m.hitPoint.x, m.hitPoint.y, 26);
            flare.addColorStop(0, `rgba(255, 250, 212, ${0.85 * m.sunIntensity})`);
            flare.addColorStop(1, 'rgba(124, 230, 215, 0)');
            ctx.fillStyle = flare;
            ctx.beginPath();
            ctx.arc(m.hitPoint.x, m.hitPoint.y, 26, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      drawClouds(rt);
      drawWindDust(rt);

      for (const g of rt.glyphs) {
        drawGlyphstone(g);
      }
      for (const m of rt.mirrors) {
        drawMirror(m, m.index === rt.selectedMirrorIndex, pal);
      }

      drawRipples(rt);
      drawSparks(rt);
      drawHeartCrystal(finalVictory ? 1 : rt.heartCharge, rt.glyphs, finalVictory ? rt.glyphs.length : rt.awakenedCount);
      drawSkyWardDome(rt);
      if (!finalVictory) {
        drawHaboobHazeAndWarning(rt);
      }
      drawCrosshair(rt);
      drawPlayHUD(pal);

      ctx.restore();
    }

    drawCornerGlyphMarks(pal);
  }

  /* ----------------------- Main Fixed 60 Hz Loop ----------------------- */

  function frame(timestamp) {
    if (!state.lastFrameTime) {
      state.lastFrameTime = timestamp;
    }
    const rawDt = (timestamp - state.lastFrameTime) / 1000;
    state.lastFrameTime = timestamp;

    const clampedDt = clamp(rawDt, 0, MAX_FRAME_DT);
    state.accumulator += clampedDt;

    let steps = 0;
    while (state.accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME) {
      stepFixed(FIXED_DT);
      state.accumulator -= FIXED_DT;
      steps += 1;
    }
    if (steps === MAX_STEPS_PER_FRAME) {
      state.accumulator = 0;
    }

    render();
    state.animationFrameId = window.requestAnimationFrame(frame);
  }

  // Initial setup.
  applyTheme(state.theme);
  applySoundUI();
  updateStatusUI();

  // Structured API for inspection & deterministic verification.
  window.GlyphHeliostat = Object.freeze({
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    stageTargetHeight: 780,
    fixedHz: FIXED_HZ,
    fixedDt: FIXED_DT,
    states: STATES,
    levels: LEVELS,
    title: 'Glyph Heliostat',
    subtitle: GAME_SUBTITLE,
    chapterCount: LEVELS.length,
    getMode: () => state.mode,
    getPhase: () => state.mode,
    isPaused: () => state.paused,
    getTheme: () => state.theme,
    isSoundEnabled: () => state.soundEnabled,
    getSelectedChapter: () => state.selectedChapterIndex + 1,
    getOpenPanel: () => state.openPanel,
    getMenuFocusIndex: () => state.menuFocusIndex,
    getResetConfirmTimer: () => state.resetConfirmTimer,
    getUnlockedChapter: () => state.records.unlockedChapter,
    resetConfirmSeconds: RESET_CONFIRM_SECONDS,
    getFixedStepsTotal: () => state.fixedStepsTotal,
    getObeliskCount: () => OBELISKS.length,
    mirrorPivotHeight: MIRROR_PIVOT_HEIGHT,
    mirrorTouchRadius: MIRROR_TOUCH_RADIUS,
    minOutDeg: MIN_OUT_DEG,
    maxOutDeg: MAX_OUT_DEG,
    defaultSpreadDeg: MIRROR_SPREAD_DEG,
    keyStepFineDeg: KEY_STEP_FINE_DEG,
    keyStepCoarseDeg: KEY_STEP_COARSE_DEG,
    glyphRadius: GLYPH_RADIUS,
    glyphChargeMax: GLYPH_CHARGE_MAX,
    chargePerBeam: GLYPH_CHARGE_PER_BEAM,
    winHoldSeconds: WIN_HOLD_SECONDS,
    getStaticCacheInfo: () => ({
      active: Boolean(staticCache.canvas),
      theme: staticCache.theme,
      rebuilds: staticCache.rebuilds
    }),
    computeSunArc: (p) => computeSunPosition(LEVELS[0], p),
    getRuntimeSnapshot: () => ({
      chapterId: state.runtime.chapterId,
      tickCount: state.runtime.tickCount,
      timeElapsed: state.runtime.timeElapsed,
      timeLeft: state.runtime.timeLeft,
      sunX: state.runtime.sun.x,
      sunY: state.runtime.sun.y,
      mirrors: state.runtime.mirrors.length,
      selectedMirrorIndex: state.runtime.selectedMirrorIndex,
      glyphs: state.runtime.glyphs.length,
      awakenedCount: state.runtime.awakenedCount,
      allAwakenedHoldTime: state.runtime.allAwakenedHoldTime,
      totalCharge: state.runtime.totalCharge,
      score: state.runtime.score,
      stars: state.runtime.stars,
      unusedCharms: state.runtime.unusedCharms,
      loseReason: state.runtime.loseReason,
      loseDetail: state.runtime.loseDetail,
      sunLockActive: state.runtime.charms.sunLock.active,
      sunLockUsesLeft: state.runtime.charms.sunLock.usesLeft,
      sunLockRemaining: state.runtime.charms.sunLock.remaining,
      sunLockTrackedGlyph: state.runtime.charms.sunLock.trackedGlyphIndex,
      sunLockTrackedMirror: state.runtime.charms.sunLock.trackedMirrorIndex,
      skyWardActive: state.runtime.charms.skyWard.active,
      skyWardUsesLeft: state.runtime.charms.skyWard.usesLeft,
      skyWardRemaining: state.runtime.charms.skyWard.remaining,
      cloudsBlockedAny: state.runtime.mirrors.some((m) => m.cloudBlocked),
      windWarningActive: state.runtime.wind.warningActive,
      windWarningRemaining: state.runtime.wind.warningRemaining,
      windGustCount: state.runtime.wind.gustCount,
      windDoubleGustCount: state.runtime.wind.doubleGustCount,
      windNextGustAt: state.runtime.wind.nextGustAt,
      windShakeTimer: state.runtime.wind.shakeTimer,
      windHazeAlpha: state.runtime.wind.hazeAlpha,
      windLastDeflections: state.runtime.wind.lastDeflectionDegs,
      cloudWarningActive: state.runtime.cloudState.warningActive,
      cloudWarningRemaining: state.runtime.cloudState.warningRemaining,
      cloudBlockTimer: state.runtime.cloudState.blockTimer,
      cloudEventCount: state.runtime.cloudState.eventCount,
      cloudNextAt: state.runtime.cloudState.nextCloudAt,
      ripplesCount: state.runtime.ripples.length,
      sparksCount: state.runtime.sparks.length,
      glyphStates: state.runtime.glyphs.map((g) => ({
        x: g.x,
        y: g.y,
        charge: g.charge,
        awakened: g.awakened,
        litBeams: g.litBeams
      })),
      mirrorOutDegs: state.runtime.mirrors.map((m) => (m.outAngle * 180) / Math.PI),
      mirrorHitGlyphs: state.runtime.mirrors.map((m) => m.hitGlyphIndex),
      mirrorOptics: state.runtime.mirrors.map((m) => ({
        incoming: m.incomingDir || null,
        normal: m.normalVec || null,
        reflected: m.reflectedDir || null
      }))
    })
  });

  render();
  state.animationFrameId = window.requestAnimationFrame(frame);
})();
