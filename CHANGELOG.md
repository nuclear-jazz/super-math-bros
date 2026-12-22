# Changelog

All notable changes to **Super Mathe Bros** are documented in this file.
Every version is tagged in Git (`vX.Y.Z`) and archived as a standalone playable snapshot under `releases/vX.Y.Z/`.

## [0.9.1] - 2026-12-22
### Fixed & Improved
- **Unstretched Portrait Start Screen (`src/startScene.js`, `styles.css`)**: Replaced vertical stretching of the widescreen Start Screen canvas on portrait phones with a responsive `480×196` square-pixel portrait stage anchored cleanly at the bottom above the footer, keeping Mario, Yoshi, the warp pipe, and all 7 villains crisp and properly proportioned.
- **Much Bigger, High-Contrast Answer Blocks & Numbers (`src/sprites.js`)**: Enlarged `?`-blocks visually (`40×40` chunky blocks with `24px` `?`) and doubled answer plaque readability (`36px` tall signs with bold `23px` / `19px` numerals and crisp borders) above both `?`-blocks and cloud-standing Answer Monsters so numbers are effortless to read on phones and laptops alike.

## [0.9.0] - 2026-12-22
### Added
- **Mobile Portrait & Landscape Optimization (`index.html`, `styles.css`, `src/main.js`)** *(Desktop/Laptop UI stays 100% unchanged)*:
  - **Portrait Phone ("Game Boy" Layout):** Dedicated tactile touch control deck (`◀`, `▼`, `▶`, `👅`, `SPRING`) positioned cleanly **below** the unobstructed 16:9 game canvas (zero overlap on Mario, Yoshi, or the ground) paired with a compact 2-row top HUD.
  - **Landscape Phone ("Nintendo Switch" Full-Fit Layout):** Full `100dvh` flex viewport with an ultra-slim 1-row top HUD (`~40px`), `object-fit: contain` canvas so the entire ground, Mario, Yoshi, and `?`-blocks are always 100% visible with zero vertical clipping, plus compact translucent corner touch controls respecting safe-area insets.
  - **Collapsible Mobile Options Drawer (`⚙`):** Houses Live Difficulty (`LEICHT | MITTEL | SCHWER`), Voice/Echo/Music/SFX toggles, `DE / EN`, `TOUCH`, and `MENÜ` cleanly on mobile (pausing gameplay while open), plus quick `♪` read button on the HUD.
  - **Mobile Start Screen & Touch Polish:** Responsive mobile Start Screen layout + `touch-action: manipulation` preventing accidental double-tap zoom.

## [0.8.0] - 2026-12-20
### Added
- **One-Way Floating Cloud Platforms for Answer Monsters (`src/sprites.js`, `src/level.js`, `src/game.js`)**:
  - Lifted all 3 stationary expressive Answer Monsters onto theme-matched **8-bit One-Way Floating Cloud Platforms** (`76px` above the floor), giving Mario and Yoshi full unobstructed ground clearance to run freely underneath Monster 1 and Monster 2 right up to Monster 3 with zero accidental collisions.
  - Classic one-way platform physics let Mario jump straight **up through** the chosen cloud and land cleanly on top to stomp the monster (with zero bump/penalty while rising upward).
  - Upgraded Yoshi's tongue action (`E` / `Shift` / **`👅 YOSHI`**) to angle smoothly diagonally upward so Yoshi can snatch elevated Answer Monsters right off their clouds from below!

## [0.7.0] - 2026-12-20
### Changed
- **Kid-Friendly Stationary Expressive Answer Monsters (`src/sprites.js`, `src/level.js`, `src/game.js`)**:
  - Answer Goombas and Koopas now stay cleanly **standing in place** (no horizontal roaming) with a generous stomp window, making stomping or Yoshi-gulping easy and frustration-free for kids.
  - Added comical randomized idle reactions right on the spot: **Huge Goofy Eyes** (complete with `"!!"` comic pop—also triggered automatically in funny surprise whenever Mario jumps overhead!), **squash-and-stretch wiggle dances**, **quick look-arounds**, and **cute stationary mini-hops**.

## [0.6.0] - 2026-12-20
### Added
- **World `1-4` Bowser Math Boss Fight**: Bowser (`BOWSER ♥♥♥`) now guards the Castle Axe bridge in `Welt 1-4`; solving the final 3 stations launches homing Star Fireballs that blast Bowser with screen shake before unlocking the Castle Axe.
- **Roaming Answer Critters + Yoshi Tongue Action**: Alternating stations feature patrolling Goombas & Koopas carrying answer plaques—stomp the right one or press **`E` / `Shift`** (or click **`👅 YOSHI`**) so Yoshi catches the answer with his pink tongue!
- **Streaks (`🔥 SERIE ×3`), Power-Ups & Secret Coin Rush Bonus Room**: Answering 3 tasks in a row spawns a bouncing **Super Mushroom** (+1 extra heart) or **Super Star** (rainbow aura + 2× score & coins) and turns the next warp pipe golden (`↓ BONUS!`)—press **`↓` / `S`** on top to enter a 10-second Underground Coin Rush Bonus Room!
- **Visual Pixel Math Hints (`src/visualHint.js`)**: Missing a task pops up a crisp pixel visual diagram—a **Ruler** for `mm/cm/m`, a **Fraction Pizza & Bar** for `1/2` / `3/4`, **Quarter-Squares** for decimals (`2.25`), and a **Number-Line** for arithmetic.
- **Coin Shop & 3-Star World Ratings (`src/storage.js`)**: Persistent Coin Bank unlocks **4 Hero Outfits** (*Classic Mario, Luigi Green, Fire Mario, Star Mario*) and **5 Yoshi Colors** (*Green, Blue, Red, Yellow, Pink*) that appear live on both the Start Screen and in gameplay, plus persistent `★ / ★★ / ★★★` ratings per world (`1-1` to `1-4`).
- **Custom Task Manager (`Aufgaben-Editor`) + JSON/CSV Import & Export**: Full in-browser editor to create, edit, filter, and delete custom tasks, play them via **`✎ Eigene` (`✎ Custom`)**, and export/import task sets as JSON or CSV.
- **World-Specific 8-Bit Chiptune Music (`src/music.js`)**: Four original looping NES-style world melodies + Coin Rush track with automatic smooth volume ducking whenever Rosalina speaks, plus a dedicated **`MUSIK AN / MUSIK AUS`** HUD toggle.

## [0.5.0] - 2026-12-20
### Added
- **Iconic Green Yoshi Follower Companion (`src/sprites.js`, `src/game.js`)**:
  - Green Yoshi now accompanies Mario throughout all 4 worlds (`1-1` Overworld, `1-2` Underground, `1-3` Sky Bridges, `1-4` Castle Finale).
  - Smooth breadcrumb trail-following keeps Yoshi trotting naturally ~`44px` behind Mario, leaping smoothly behind him over warp pipes, sky bridges, and lava pits, and warping safely beside him on Star Rescues and checkpoints.
  - Animated idle breathing, 2-step orange-boot walking stride with dust puffs, airborne jump pose, and joyful celebratory hops with sparkles whenever Mario answers a math `?`-block correctly or clears a level.

## [0.4.0] - 2026-12-20
### Added
- **Animated Start Screen Stage (`src/startScene.js`)**:
  - Added a live HTML5 Canvas overworld stage on the Start Screen keeping **Mario** alongside a detailed, iconic **Green Yoshi** (big green snout, tall white eyes, red crests, white cheek & belly, red saddle, green tail, orange boots) on the left and a **green Warp Pipe** on the right.
  - Randomized spawner brings **1 anti-Mario character at a time** (strictly max 1 on screen, randomized 1.8–4.5s cooldown) selected randomly from **7 classic villains** (Goomba, Green Koopa, Red Koopa, Buzzy Beetle, Spiny, Shy Guy, Boo), entering randomly by either **exiting the right warp pipe** or **falling from the right sky**.
  - **Close-range Yoshi tongue catch:** Villains walk right up close to Yoshi before he flicks his pink tongue at close range, gulps them with sparkles (`MAMPF!` / `NOM!`), and Mario cheers alongside him.
- **Start Menu Cosmetics & Labels**:
  - Simplified Start Screen subtitle to **`MATHE-ABENTEURER`** (DE) / **`MATH ADVENTURER`** (EN), removing `8-BIT` and `(8–10 JAHRE)`.
  - Standardized all 8 topic buttons to a uniform cue + name format (`+ Plus`, `- Minus`, `× Mal`, `: Geteilt`, `cm Längen`, `1/2 Brüche`, `2.25 Dezimal`, `★ Gemischt` and English equivalents).

## [0.3.0] - 2026-12-20
### Added
- **Human Neural Rosalina Voice + Cosmic Shimmer Reverb (`src/voice.js`, `scripts/server.py`)**:
  - Replaced robotic browser TTS with warm, human neural voices (**German `de-DE-SeraphinaMultilingualNeural`** & **English `en-US-AvaMultilingualNeural`**).
  - Pre-generated **28 studio-clear `.mp3` clips** (`assets/voice/clips/`) for instant offline greetings, all 9 mixed German & 9 mixed English celebration phrases, and all 4 world-clear messages.
  - Added cached local `/api/tts` endpoint in `scripts/server.py` (with background prefetching) so every dynamic math task is spoken in Rosalina's natural human voice and cached on disk.
  - Added a procedural **Web Audio starry cathedral reverb + warm vocal EQ** chain inspired by *Super Mario Galaxy*, plus a Start Screen **`♪ ROSALINA TESTEN`** preview button and HUD **`ECHO AN / ECHO AUS`** toggle.
  - Removed robotic pitch distortion on offline fallback (`pitch = 1.0`).

## [0.2.0] - 2026-12-20
### Added
- **Progressive 4-World Adventure (`1-1` → `1-2` → `1-3` → `1-4`)**: Always starts at `Welt 1-1` and advances seamlessly through `Welt 1-2` (Underground Cavern with blue brick ceiling & cyan pipes), `Welt 1-3` (Sky Bridges over sunset clouds with kid-friendly Star Rescue bounce), and `Welt 1-4` (Castle Finale with torches, bubbling lava bridges, and classic Castle Axe finish), carrying score & coins forward.
- **Natural Multi-Frame Mario Movement**: Velocity-coupled 4-step walking/running stride cycle with natural weight bob, turnaround skid pose & sound, distinct rising jump vs. falling pose, victory cheer pose, and crisp pixel dust puffs on takeoff, landing, and braking.
- **Rosalina Voice Companion (`src/voice.js`)**: Uses Web Speech API in German (default) and English with a calm, gentle cosmic tone + starry chime to automatically read each math task aloud (converting `×`, `:`, `mm/cm/m`, `1/2`, `2.25` into natural speech) and celebrate correct answers with a shuffled deck of 9 varied cosmic phrases per language, paired with a pixel Rosalina portrait speech bubble and HUD **`♪ VORLESEN` / `STIMME AN`** controls (plus `R` key shortcut).

## [0.1.0] - 2026-12-20
### Added
- Classic 8-bit NES-inspired side-scrolling math platformer (`Welt 1-1`) for ages 8–10 built with zero-dependency HTML5 Canvas, native ES Modules, and Web Audio 8-bit sound synthesis.
- **German (`DE`) default UI** with instant live switching to **English (`EN`)** on both Start Screen and in-game HUD.
- **Start Screen** with Practice Target selection (`+ Plus`, `- Minus`, `× Mal`, `: Geteilt`, `mm / cm / m`, `Brüche (1/2)`, `Dezimal (2.25)`, `Gemischt`) and Difficulty selection (`Leicht`, `Mittel`, `Schwer`).
- **Live Difficulty Switcher** directly inside the running game HUD (`LEICHT | MITTEL | SCHWER`) that updates upcoming math tasks immediately without resetting level progress.
- **8 Math `?`-Block Stations** per run with 3 answer blocks, coin bursts, particle effects, kid-friendly hints on wrong answers, 3-heart checkpoint safety, and castle flagpole finish with accuracy summary.
- Keyboard controls (`Arrow Keys` / `WASD` + `Space` / `W` / `Up`) plus toggleable on-screen touch buttons (`◀`, `▶`, `SPRING`).
- Release & rollback workflow (`scripts/release.sh`, `scripts/rollback.sh`, `releases/v0.1.0/`).
