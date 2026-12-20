# Super Mathe Bros (8-Bit Math Platformer)

Classic 8-bit NES-inspired browser platformer focused on mathematics practice for kids aged 8–10 (`+`, `-`, `×`, `:`, `mm/cm/m`, fractions like `1/2`, decimals like `2.25`), with **German default UI** and instant **English toggle**.

## Quick Start

```bash
./scripts/serve.sh 8080
```

Then open `http://localhost:8080` in your browser.

## Versioning & Rollback

Every version is tagged in Git (`v0.1.0`, `v0.2.0`, …) and archived as a self-contained snapshot inside `releases/vX.Y.Z/`.

- **List available releases:**
  ```bash
  git tag -l
  ls releases/
  ```
- **Roll back working files to a previous release (creates a safe backup branch first):**
  ```bash
  ./scripts/rollback.sh v0.1.0
  ```
- **Run an archived release directly without changing Git history:**
  ```bash
  python3 -m http.server 8081 --directory releases/v0.1.0
  ```
