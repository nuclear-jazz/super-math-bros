#!/usr/bin/env python3
"""Super Mathe Bros local HTTP server with cached Neural TTS (/api/tts) for Rosalina's voice."""
import asyncio
import hashlib
import json
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

try:
    import edge_tts
    HAS_EDGE_TTS = True
except ImportError:
    HAS_EDGE_TTS = False

ROOT = Path(__file__).resolve().parent.parent
CACHE_DIR = ROOT / "assets" / "voice" / "cache"
CACHE_DIR.mkdir(parents=True, exist_ok=True)

VOICES = {
    "de": {"voice": "de-DE-SeraphinaMultilingualNeural", "rate": "-6%", "pitch": "+2Hz"},
    "en": {"voice": "en-US-AvaMultilingualNeural", "rate": "-5%", "pitch": "+2Hz"},
}


async def _synthesize(text: str, lang: str, out_path: Path):
    cfg = VOICES.get(lang, VOICES["de"])
    comm = edge_tts.Communicate(text, cfg["voice"], rate=cfg["rate"], pitch=cfg["pitch"])
    await comm.save(str(out_path))


def get_or_generate_tts(text: str, lang: str) -> Path:
    safe_lang = "en" if lang == "en" else "de"
    clean_text = text.strip()[:240]
    key = hashlib.sha256(f"{safe_lang}|{VOICES[safe_lang]['voice']}|{clean_text}".encode("utf-8")).hexdigest()[:24]
    out_path = CACHE_DIR / f"{safe_lang}_{key}.mp3"
    if out_path.exists() and out_path.stat().st_size > 200:
        return out_path
    tmp_path = CACHE_DIR / f".tmp_{safe_lang}_{key}.mp3"
    asyncio.run(_synthesize(clean_text, safe_lang, tmp_path))
    tmp_path.replace(out_path)
    return out_path


class MathBrosHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        # Avoid stale JS/CSS caching across releases
        if self.path.endswith((".js", ".css", ".html", ".json")):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/tts/status":
            payload = json.dumps({
                "neural": HAS_EDGE_TTS,
                "voices": {k: v["voice"] for k, v in VOICES.items()},
            }).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return

        if parsed.path == "/api/tts":
            if not HAS_EDGE_TTS:
                self.send_error(503, "edge-tts is not installed")
                return
            qs = parse_qs(parsed.query)
            text = (qs.get("text") or [""])[0].strip()
            lang = (qs.get("lang") or ["de"])[0].strip().lower()
            if not text:
                self.send_error(400, "Missing text parameter")
                return
            try:
                mp3_path = get_or_generate_tts(text, lang)
                data = mp3_path.read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", "audio/mpeg")
                self.send_header("Content-Length", str(len(data)))
                self.send_header("Cache-Control", "public, max-age=86400")
                self.end_headers()
                self.wfile.write(data)
            except Exception as exc:
                self.send_error(502, f"TTS generation failed: {exc}")
            return

        super().do_GET()

    def log_message(self, format, *args):
        sys.stderr.write(f"[MathBros] {args[0]}\n")


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    server = ThreadingHTTPServer(("0.0.0.0", port), MathBrosHandler)
    print(f"Serving Super Mathe Bros (Neural TTS={'ON' if HAS_EDGE_TTS else 'OFF'}) at http://localhost:{port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
