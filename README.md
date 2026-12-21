# Super Mathe Bros

Classic 8-bit NES-inspired math adventure for kids (**Mathe-Abenteurer**), covering `+`, `-`, `×`, `:`, metric units (`mm`, `cm`, `m`), fractions (`1/2`, `3/4`), and decimals (`2.25`), with **German default UI** and instant **English toggle**.

## Play Online (GitHub Pages)
**https://nuclear-jazz.github.io/super-math-bros/**

## Features (`v0.8.0`)
- **4 Progressive Worlds (`1-1` → `1-2` → `1-3` → `1-4`):** Overworld, Underground Cavern, Sky Bridges (with Star Rescue), and Castle Finale featuring the **Bowser Math Boss Fight**.
- **Mario + Iconic Yoshi Companion:** Natural multi-frame walking/skidding animations, Yoshi following Mario across all worlds, animated Start Screen with Mario & Yoshi eating randomized anti-Mario villains, and upward Yoshi tongue action (`E` / `Shift`).
- **Kid-Friendly One-Way Cloud Platforms & Expressive Monsters:** Standing Goombas & Koopas lifted onto fluffy one-way clouds (run freely underneath, jump straight up through the chosen cloud!) with silly Huge Goofy Eyes, wiggles, and mini-hops.
- **Rosalina Voice Companion + 8-Bit Chiptune Music:** 28 pre-generated human neural `.mp3` clips with Web Audio cosmic reverb (plus cached live `/api/tts` when running locally) and 4 world-specific chiptune melodies with auto-ducking.
- **Streaks, Power-Ups, Bonus Room, Visual Math Hints, Coin Shop & Custom Task Editor (JSON/CSV):** Built-in `🪙 Münz-Shop` (unlock Hero outfits & Yoshi colors) and `✎ Aufgaben-Editor`.

## Local Run (with Live Neural `/api/tts`)

```bash
./scripts/serve.sh 8080
```

Then open `http://localhost:8080`.

## Versioning & Rollback

Every version is tagged in Git (`v0.1.0` – `v0.8.0`) and archived as a standalone playable snapshot under `releases/vX.Y.Z/`.

```bash
git tag -l
./scripts/rollback.sh v0.7.0
```
