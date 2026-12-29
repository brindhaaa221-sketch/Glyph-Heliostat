# Glyph Heliostat

A 2D mirror and sunlight puzzle game set across golden sandstone temples and sunlit deserts. Redirect reflected sunbeams to awaken magical glyphstones and restore the heart crystal and sunwell before the sun sets.

## Current Phase

**Phase 2 — Responsive Sandstone/Gold UI Shell**
- Responsive `1280×780` sandstone and gold UI stage wrapping the `1280×720` HTML5 Canvas.
- Subtitle: *"Catch the sun in your mission, wake glyph stones before the eclipse"*.
- `Cinzel` and `Barlow` font stacks with local zero-dependency fallbacks.
- Persistent **Light / Dark** theme toggle (`Sunlit Sandstone` and `Eclipse Obsidian`).
- Six control buttons with keyboard shortcuts: **Start (`Enter`)**, **Restart (`R`)**, **Pause (`Esc`)**, **Chapter (`T`)**, **Sound (`M`)**, and **Results**.
- Four quick-help cards covering Aim Mirrors, Wake Glyphs, Sun Lock (`Q`), and Sky Ward (`E`).
- Chapter selection and results/records panels wired to `localStorage` (chapters unlock in order; direct entry with no dialogues or cutscenes).

## Tech Stack

- HTML5 (`index.html`)
- CSS3 (`styles.css`)
- Vanilla JavaScript & HTML5 Canvas 2D (`script.js`)
- No external libraries, frameworks, fonts, or media files.

## Planned Controls

| Input | Action |
| --- | --- |
| Click / Tap + Aim | Select a mirror and aim its reflected beam at a glyph |
| `1`–`9` or `Tab` | Select mirror |
| `A` / `D` or `←` / `→` | Rotate selected mirror |
| `Q` | Activate **Sun Lock** (automatic sun tracking, when available) |
| `E` | Activate **Sky Ward** (shield against wind and cloud, when available) |

## Five-Chapter Campaign

1. **First Light** — 2 mirrors, 2 stationary glyphs at dawn.
2. **Wandering Glyphs** — Moving glyphs; introduces **Sun Lock (`Q`)**.
3. **The Hungry Stones** — 3 mirrors, moving glyphs that lose charge when unlit.
4. **The Haboob** — Sandstorms and wind disturb mirror angles; introduces **Sky Ward (`E`)**.
5. **The Eclipse** — 4 moving glyphs, stronger winds, sunlight-blocking clouds, and an eclipse.

## Project Structure

```text
Glyph Heliostat/
├── index.html   # Page shell and 1280×720 canvas
├── styles.css   # Sandstone desert theme and responsive canvas framing
├── script.js    # Canvas initialization, chapter config, and setup render loop
├── README.md    # Project overview and run instructions
└── analysis.md  # Technical and gameplay design analysis
```

## Running Locally

Open `index.html` directly in a modern web browser (no build step required).
