# Glyph Heliostat

A 2D mirror and sunlight puzzle game set across golden sandstone temples and sunlit deserts. Redirect reflected sunbeams to awaken magical glyphstones and restore the heart crystal and sunwell before the sun sets.

## Current Phase

**Phase 1 — Project Setup**
- Initialized the `1280×720` HTML5 Canvas shell with title presentation (`Glyph Heliostat`).
- Linked pure CSS (`styles.css`) and vanilla JavaScript (`script.js`) with zero external dependencies or assets.
- Prepared agreed constants and chapter definitions for the five-chapter campaign.
- Direct-entry design: no character introductions, dialogues, or cutscenes.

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
