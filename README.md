# Orrery Gyroscope (`G1380`)

> **BALANCE THE UNIVERSE.**

**Genre:** Strategy  
**Difficulty:** Medium  
**Live Game URL:** [https://ajayzion2007-crypto.github.io/G1380_Orrery_Gyroscope/](https://ajayzion2007-crypto.github.io/G1380_Orrery_Gyroscope/)  
**GitHub Repository:** [https://github.com/ajayzion2007-crypto/G1380_Orrery_Gyroscope](https://github.com/ajayzion2007-crypto/G1380_Orrery_Gyroscope)

---

## Description

Command ancient brass celestial orrery networks. Counteract cosmic jolts on tilting gyroscope platforms, time every adjustment around retrograde planetary arms, and keep mechanical noise low so you don't wake the sentries patrolling the central walkway.

---

## Screenshots

The welcome page features an interactive custom SVG preview and theme tailored to **Orrery Gyroscope**, transitioning directly into the 60 FPS HTML5 Canvas arena.

---

## Features

- 4 brass celestial observatory levels
- Tilting gyroscope platforms with periodic external jolts
- Forward and retrograde planetary arms with noise-spike zones
- Sound-sensitive patrolling sentries and expanding sound-wave ripples

---

## Gameplay Instructions

Level all gyroscope platforms within ±5° simultaneously without letting the Noise Meter reach 100%. Avoid adjusting when red retrograde arms sweep past or when sentries are nearby.

## Controls

| Input | Action |
|-------|--------|
| `Mouse Click / E / 1-4` | Select gyroscope |
| `Left / Right Arrows` | Adjust selected gyroscope arm |
| `Space` | Apply stabilization pulse |

---

## Technologies Used

- **HTML5 & HTML5 Canvas**
- **CSS3** (Custom theme, animations, responsive layout)
- **Vanilla JavaScript (ES6+)**
- **Web Audio API** (Procedural sound effects)
- **localStorage** (Persistent high scores and progress)

---

## Project Folder Structure

```text
G1380_Orrery_Gyroscope/
├── index.html
├── README.md
├── LICENSE
├── .gitignore
├── assets/
│   └── icons/
│       └── gamehub.svg
├── css/
│   ├── common.css
│   └── style.css
├── js/
│   ├── common.js
│   └── game.js
├── docs/
│   ├── GAMEPLAY.md
│   └── DEVELOPMENT.md
└── .github/
    └── workflows/
        └── deploy.yml
```

---

## Installation & Local Setup

1. Clone this repository:
   ```bash
   git clone https://github.com/ajayzion2007-crypto/G1380_Orrery_Gyroscope.git
   cd G1380_Orrery_Gyroscope
   ```
2. Start a local static server (or use **VS Code Live Server**):
   ```bash
   python -m http.server 5500
   ```
3. Open `http://localhost:5500/` in your browser.

---

## GitHub Pages Deployment

This repository deploys automatically via GitHub Actions (`.github/workflows/deploy.yml`) on every push to `main` (and supports manual `workflow_dispatch`).

---

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/improvement`)
3. Commit your changes and open a Pull Request

## Credits

Developed by **Team T113**. Licensed under the [MIT License](./LICENSE).

---

## Automated Smoke Test & Scripts

- Start local server: `npm start` (or `python -m http.server 5500`)
- Run standalone smoke test: `npm test`
- Press `Escape` or `P` anytime during gameplay to pause/resume (auto-pauses when switching browser tabs).
