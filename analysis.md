# Glyph Heliostat — Design & Technical Analysis

## 1. Concept & Design Pillars

- **Direct Entry:** Start and level selection drop the player directly into playable gameplay. No character introductions, dialogues, or cutscenes.
- **Readable Sunlight Physics:** High-contrast golden beams against warm sandstone silhouettes make incidence, reflection, and glyph charging immediately clear without text tutorials.
- **Progressive Mastery:** Five chapters introduce one major twist at a time while preserving unified controls, HUD, and scoring rules.
- **Zero-Dependency Web Build:** Pure HTML, CSS, vanilla JavaScript, and a native `1280×720` Canvas 2D surface.

## 2. Core Gameplay Loop & Mechanics

1. **Moving Sun:** The sun travels across the desert sky over each chapter's timer, changing the incoming beam angle and driving atmospheric lighting toward sunset.
2. **Mirror Selection & Aiming:**
   - Pointer/touch: click or tap a mirror, then aim its reflected beam toward a glyphstone.
   - Keyboard: number keys or `Tab` cycle/select mirrors; `A`/`D` or `ArrowLeft`/`ArrowRight` rotate the selected mirror smoothly.
3. **Reflection Geometry:**
   - Given normalized incoming beam direction `D` and mirror unit normal `N`, the reflected ray direction is `R = D - 2 * dot(D, N) * N`.
   - Beams are cast from the sun source to mirrors and from mirrors to glyphs (and optional secondary mirrors), with clear visual hit feedback and glow halos.
4. **Glyphstones & Decay:**
   - Each glyphstone accumulates charge (`0` to `1`) while struck by a beam until it awakens.
   - Starting in Chapter 3 (**The Hungry Stones**), unlit glyphs lose charge over time, encouraging efficient beam routing and timely retargeting.
5. **Active Charms:**
   - **Sun Lock (`Q`):** Temporarily tracks the moving sun automatically to keep reflected alignment steady (introduced in Chapter 2).
   - **Sky Ward (`E`):** Temporarily shields mirrors and sunlight from wind gusts and cloud cover (introduced in Chapter 4).
6. **Win / Loss Condition:**
   - Awaken all glyphstones to recharge the **heart crystal** (and restore the **sunwell** in Chapter 5) before the sunset timer expires.

## 3. Chapter Progression

| # | Chapter | Mirrors | Glyphs | Key Mechanics | Charms Available |
| - | --- | - | - | --- | --- |
| 1 | First Light | 2 | 2 | Stationary glyphs at dawn | None |
| 2 | Wandering Glyphs | 2 | 2 | Moving glyphs | Sun Lock (`Q`) |
| 3 | The Hungry Stones | 3 | 3 | Moving glyphs + unlit charge decay | Sun Lock (`Q`) |
| 4 | The Haboob | 3 | 3 | Sandstorms & wind disturb mirror angles | Sun Lock (`Q`), Sky Ward (`E`) |
| 5 | The Eclipse | 3 | 4 | Stronger winds, clouds blocking sunlight, eclipse event | Sun Lock (`Q`), Sky Ward (`E`) |

## 4. HUD, Scoring & Persistence

- **HUD Readouts:** Total glyph/crystal charge, remaining sunset time, active charm status (`Q` / `E`), and chapter par target.
- **Results Screens:**
  - Per-level results after each chapter showing stars, points, par comparison, and direct **Retry** / **Next** actions.
  - Final results screen when both the heart crystal and sunwell are restored at the end of Chapter 5.
- **Persistence (`localStorage`):** Key `glyph_heliostat_records_v1` storing unlocked chapter index, best stars, best score, and best remaining time per chapter. Chapters unlock strictly in order.

## 5. Technical Architecture

- **Canvas:** Logical resolution locked at `1280×720` (`aspect-ratio: 16 / 9` CSS scaling for clean fit across viewports).
- **Loop:** `requestAnimationFrame` with clamped `dt` (`<= 0.05s`) so tab switching cannot cause physics spikes.
- **State Discipline:** All game logic encapsulated in an IIFE in `script.js` with strict mode, zero external dependencies, and predictable state transitions (`setup`, later expanding to `title`, `levelSelect`, `playing`, `levelResults`, `finalResults`).

## 6. Key Edge Cases to Guard in Implementation

- **Angle Wrap & Mirror Normal Orientation:** Ensure front/back mirror surface handling is intuitive so players never get stuck reflecting backward.
- **Ray-Circle Hit Precision:** Generous glyphstone hit tolerance paired with clear visual lock-on glow prevents frustrating pixel-hunting.
- **Decay Balance:** Unlit glyph decay rate must remain recoverable by the player even during haboob gusts or eclipse dimming.
- **Touch & Keyboard Coexistence:** Selecting a mirror via pointer must stay synchronized with keyboard `Tab`/number selection.
- **Direct Retry/Next Reset:** Resetting a level must cleanly clear timers, wind gusts, clouds, charm durations, and partial glyph charges without leaking `requestAnimationFrame` loops.

## 7. Phase 1 Setup Verification Checklist

- [x] `index.html`, `styles.css`, `script.js`, `README.md`, and `analysis.md` created.
- [x] `1280×720` canvas initialized with the game title (`Glyph Heliostat`).
- [x] CSS and vanilla JavaScript properly linked with zero external assets or license files.
- [x] Verify JavaScript syntax and open page without console/runtime errors.
- [x] Commit Phase 1 setup.
