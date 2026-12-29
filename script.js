(function () {
  'use strict';

  const CANVAS_WIDTH = 1280;
  const CANVAS_HEIGHT = 720;
  const GAME_TITLE = 'GLYPH HELIOSTAT';
  const STORAGE_KEY = 'glyph_heliostat_records_v1';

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
      mirrors: 2,
      glyphs: 2,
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
      mirrors: 2,
      glyphs: 2,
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
      mirrors: 3,
      glyphs: 3,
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
      mirrors: 3,
      glyphs: 3,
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
      mirrors: 3,
      glyphs: 4,
      movingGlyphs: true,
      decay: true,
      wind: true,
      clouds: true,
      eclipse: true,
      charms: Object.freeze(['sunLock', 'skyWard'])
    })
  ]);

  const canvas = document.getElementById('gameCanvas');
  if (!canvas) {
    throw new Error('Canvas element #gameCanvas was not found.');
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to acquire 2D rendering context.');
  }

  // Ensure exact logical canvas dimensions.
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  const state = {
    phase: 'setup',
    elapsed: 0,
    lastFrameTime: 0,
    animationFrameId: null,
    selectedChapterIndex: 0,
    storageKey: STORAGE_KEY,
    chapters: CHAPTERS,
    charms: CHARMS
  };

  function drawSky(t) {
    const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    sky.addColorStop(0.0, '#1f2338');
    sky.addColorStop(0.28, '#5f3b32');
    sky.addColorStop(0.56, '#c47b3b');
    sky.addColorStop(0.78, '#ecc06f');
    sky.addColorStop(1.0, '#d19242');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle atmospheric sun halo near the dawn horizon.
    const sunX = CANVAS_WIDTH * 0.5;
    const sunY = 232 + Math.sin(t * 0.45) * 6;
    const pulse = 1 + Math.sin(t * 1.1) * 0.03;

    const outerGlow = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 270 * pulse);
    outerGlow.addColorStop(0.0, 'rgba(255, 245, 198, 0.85)');
    outerGlow.addColorStop(0.22, 'rgba(255, 210, 118, 0.42)');
    outerGlow.addColorStop(0.58, 'rgba(229, 145, 58, 0.14)');
    outerGlow.addColorStop(1.0, 'rgba(229, 145, 58, 0)');
    ctx.fillStyle = outerGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 270 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Sun disc.
    const disc = ctx.createRadialGradient(sunX, sunY - 12, 8, sunX, sunY, 64);
    disc.addColorStop(0.0, '#fffce8');
    disc.addColorStop(0.72, '#ffe18b');
    disc.addColorStop(1.0, '#f3ad4a');
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 64, 0, Math.PI * 2);
    ctx.fill();

    // Subtle sunbeam rays radiating from the disc.
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(t * 0.04);
    ctx.strokeStyle = 'rgba(255, 239, 184, 0.12)';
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

  function drawDunes() {
    // Distant ridge.
    ctx.fillStyle = '#a86931';
    ctx.beginPath();
    ctx.moveTo(0, 500);
    ctx.quadraticCurveTo(220, 445, 480, 492);
    ctx.quadraticCurveTo(790, 540, 1020, 466);
    ctx.quadraticCurveTo(1160, 428, CANVAS_WIDTH, 474);
    ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.lineTo(0, CANVAS_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Mid dune.
    ctx.fillStyle = '#7e4b24';
    ctx.beginPath();
    ctx.moveTo(0, 558);
    ctx.quadraticCurveTo(310, 505, 640, 560);
    ctx.quadraticCurveTo(960, 610, CANVAS_WIDTH, 536);
    ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.lineTo(0, CANVAS_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Temple courtyard floor.
    const floor = ctx.createLinearGradient(0, 588, 0, CANVAS_HEIGHT);
    floor.addColorStop(0, '#5a361a');
    floor.addColorStop(1, '#361f0e');
    ctx.fillStyle = floor;
    ctx.fillRect(0, 588, CANVAS_WIDTH, CANVAS_HEIGHT - 588);

    // Subtle carved stone seam lines.
    ctx.strokeStyle = 'rgba(246, 213, 152, 0.14)';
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

  function drawTempleSilhouette() {
    ctx.fillStyle = '#472a15';

    // Left and right stepped pylons.
    const drawPylon = (x, mirrorDir) => {
      ctx.beginPath();
      ctx.moveTo(x, 588);
      ctx.lineTo(x + 28 * mirrorDir, 330);
      ctx.lineTo(x + 150 * mirrorDir, 330);
      ctx.lineTo(x + 178 * mirrorDir, 588);
      ctx.closePath();
      ctx.fill();

      // Pylon cornice.
      ctx.fillStyle = '#683f20';
      ctx.fillRect(
        mirrorDir > 0 ? x + 18 : x - 160,
        314,
        142,
        18
      );

      // Carved niche accent.
      ctx.fillStyle = '#2d1a0c';
      ctx.fillRect(
        mirrorDir > 0 ? x + 68 : x - 110,
        388,
        42,
        200
      );

      ctx.fillStyle = '#472a15';
    };

    drawPylon(22, 1);
    drawPylon(CANVAS_WIDTH - 22, -1);

    // Distant sandstone pillars framing the courtyard.
    const pillarXs = [292, 948];
    for (const px of pillarXs) {
      ctx.fillStyle = '#583419';
      ctx.fillRect(px, 444, 40, 144);
      ctx.fillStyle = '#734522';
      ctx.fillRect(px - 6, 434, 52, 12);
      ctx.fillRect(px - 8, 578, 56, 10);
    }

    // Center sunwell pedestal base (placeholder silhouette for the heart crystal shrine).
    ctx.fillStyle = '#4d2e17';
    ctx.fillRect(540, 560, 200, 28);
    ctx.fillStyle = '#673d1e';
    ctx.fillRect(566, 540, 148, 20);

    // Carved gold inlay ring on the courtyard floor.
    ctx.save();
    ctx.strokeStyle = 'rgba(246, 213, 152, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(640, 588, 122, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawTitleOverlay() {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Decorative carved rule above the title.
    const centerX = CANVAS_WIDTH * 0.5;
    const titleY = 398;

    ctx.strokeStyle = 'rgba(246, 213, 152, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(centerX - 240, titleY - 56);
    ctx.lineTo(centerX - 28, titleY - 56);
    ctx.moveTo(centerX + 28, titleY - 56);
    ctx.lineTo(centerX + 240, titleY - 56);
    ctx.stroke();

    // Small diamond glyph emblem.
    ctx.fillStyle = '#ffe59c';
    ctx.beginPath();
    ctx.moveTo(centerX, titleY - 67);
    ctx.lineTo(centerX + 11, titleY - 56);
    ctx.lineTo(centerX, titleY - 45);
    ctx.lineTo(centerX - 11, titleY - 56);
    ctx.closePath();
    ctx.fill();

    // Main title with warm carved shadow.
    ctx.font = 'bold 62px Georgia, "Times New Roman", serif';
    ctx.fillStyle = 'rgba(32, 18, 8, 0.85)';
    ctx.fillText(GAME_TITLE, centerX + 3, titleY + 4);

    const titleGrad = ctx.createLinearGradient(0, titleY - 30, 0, titleY + 30);
    titleGrad.addColorStop(0.0, '#fff4cf');
    titleGrad.addColorStop(0.55, '#f2c46d');
    titleGrad.addColorStop(1.0, '#c88031');
    ctx.fillStyle = titleGrad;
    ctx.fillText(GAME_TITLE, centerX, titleY);

    // Subtle divider below title.
    ctx.strokeStyle = 'rgba(246, 213, 152, 0.42)';
    ctx.beginPath();
    ctx.moveTo(centerX - 180, titleY + 48);
    ctx.lineTo(centerX + 180, titleY + 48);
    ctx.stroke();

    // Minimal subtitle — no dialogue, no story intro.
    ctx.font = '18px Georgia, "Times New Roman", serif';
    ctx.fillStyle = 'rgba(253, 241, 214, 0.84)';
    ctx.fillText('2D Sunlight & Mirror Temple Puzzle', centerX, titleY + 78);

    ctx.restore();
  }

  function drawCornerGlyphMarks() {
    ctx.save();
    ctx.strokeStyle = 'rgba(246, 213, 152, 0.22)';
    ctx.lineWidth = 1.5;

    const pad = 22;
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
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    drawSky(state.elapsed);
    drawDunes();
    drawTempleSilhouette();
    drawTitleOverlay();
    drawCornerGlyphMarks();
  }

  function tick(timestamp) {
    if (!state.lastFrameTime) {
      state.lastFrameTime = timestamp;
    }
    const dt = Math.min((timestamp - state.lastFrameTime) / 1000, 0.05);
    state.lastFrameTime = timestamp;
    state.elapsed += dt;

    render();
    state.animationFrameId = window.requestAnimationFrame(tick);
  }

  // Minimal read-only handle for inspection/verification.
  window.GlyphHeliostat = Object.freeze({
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    title: 'Glyph Heliostat',
    getPhase: () => state.phase,
    chapterCount: CHAPTERS.length
  });

  render();
  state.animationFrameId = window.requestAnimationFrame(tick);
})();
