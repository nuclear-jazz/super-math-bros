# Changelog

All notable changes to **Super Mathe Bros** are documented in this file.
Every version is tagged in Git (`vX.Y.Z`) and archived as a standalone playable snapshot under `releases/vX.Y.Z/`.

## [0.1.0] - 2026-12-20
### Added
- Classic 8-bit NES-inspired side-scrolling math platformer (`Welt 1-1`) for ages 8–10 built with zero-dependency HTML5 Canvas, native ES Modules, and Web Audio 8-bit sound synthesis.
- **German (`DE`) default UI** with instant live switching to **English (`EN`)** on both Start Screen and in-game HUD.
- **Start Screen** with Practice Target selection (`+ Plus`, `- Minus`, `× Mal`, `: Geteilt`, `mm / cm / m`, `Brüche (1/2)`, `Dezimal (2.25)`, `Gemischt`) and Difficulty selection (`Leicht`, `Mittel`, `Schwer`).
- **Live Difficulty Switcher** directly inside the running game HUD (`LEICHT | MITTEL | SCHWER`) that updates upcoming math tasks immediately without resetting level progress.
- **8 Math `?`-Block Stations** per run with 3 answer blocks, coin bursts, particle effects, kid-friendly hints on wrong answers, 3-heart checkpoint safety, and castle flagpole finish with accuracy summary.
- Keyboard controls (`Arrow Keys` / `WASD` + `Space` / `W` / `Up`) plus toggleable on-screen touch buttons (`◀`, `▶`, `SPRING`).
- Release & rollback workflow (`scripts/release.sh`, `scripts/rollback.sh`, `releases/v0.1.0/`).
