# Jade Tablet Catoptric

A 2D HTML5 Canvas catoptric light-reflection puzzle game set inside an ancient imperial terrace garden. Guide the scholar across floating jade platforms, rotate parabolic reflector mirrors, and channel golden sunbeams onto the solar receivers while evading Level 2 hazards.

## Features

- **Parabolic Light Raytracing**: Real-time ray-parabola intersection, surface normal calculation, and multi-bounce reflection (`M1`–`M4`) with platform and falling counterweight occlusion.
- **Two Complete Levels**:
  - **Level 1 — Imperial Sun Terrace**: Introductory 2-mirror reflection puzzle (`Sun → M1 → M2 → R1`) with interactive step-by-step hints and no hazards.
  - **Level 2 — Imperial Eclipse Court**: Multi-tier 4-mirror layout requiring both a 3-bounce alignment (`R1`) and 2-bounce alignment (`R2`) while dodging **Cracking Stone Counterweights** and a **3-second Trailing Shadow**.
- **Responsive Desktop & Mobile UI**: Main menu, level select with persistent `localStorage` best scores/times, Scholar's Manual instructions modal, HUD with live timer, pause/resume, restart, game-over summary, and touch controls.
- **Synthesized Web Audio**: Pentatonic background music and procedural sound effects with independent persisted toggles (`Music` and `SFX`).

## Controls

| Action | Desktop | Mobile / Touch |
| --- | --- | --- |
| Move Left / Right | `A` / `D` or `ArrowLeft` / `ArrowRight` | `◀` / `▶` |
| Jump | `W`, `ArrowUp`, or `Space` | `▲` |
| Drop Through Ledge | `S` or `ArrowDown` | `▼` |
| Rotate Active Mirror | `Q` / `E`, `Z` / `C`, `[` / `]`, or Mouse Wheel | `↺` / `↻` |
| Fine Aim | Hold `Shift` while rotating | — |
| Reset Active Mirror | `X` | — |
| Restart Level | `R` | HUD Restart button |
| Pause / Resume | `P` or `Esc` | HUD Pause button |

## Project Structure

- `index.html` — Single-screen canvas layout, HUD, overlays, and touch control markup.
- `style.css` — Jade-and-gold responsive styling, keyboard `:focus-visible` rings, and `prefers-reduced-motion` support.
- `game.js` — Game loop, level configurations (`LEVEL_CONFIGS`), physics & sprite collisions, parabolic raytracer, hazard systems, Web Audio engine, and `localStorage` persistence.
- `tests/verify_game.py` — Automated regression test suite for DOM bindings, JS syntax, Level 1 & Level 2 raytracing solutions, counterweight occlusion, and 3-second shadow interpolation.
- `vercel.json` — Static deployment configuration and security/cache headers.

## Running Locally

1. Open the project folder in VS Code and launch `index.html` with **Live Server**, or run a static server:
   ```bash
   python -m http.server 8000
   ```
2. Open `http://localhost:8000` in any modern desktop or mobile browser.

## Running Automated Tests

```bash
python tests/verify_game.py
```
