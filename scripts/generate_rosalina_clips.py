#!/usr/bin/env python3
"""Pre-generate serene, human-sounding Rosalina neural voice MP3 clips for offline instant playback."""
import asyncio
import json
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
CLIPS_DIR = ROOT / "assets" / "voice" / "clips"
MANIFEST_PATH = ROOT / "assets" / "voice" / "manifest.json"

VOICES = {
    "de": {"voice": "de-DE-SeraphinaMultilingualNeural", "rate": "-6%", "pitch": "+2Hz"},
    "en": {"voice": "en-US-AvaMultilingualNeural", "rate": "-5%", "pitch": "+2Hz"},
}

CLIPS = {
    "de": {
        "greet": "Hallo! Ich bin Rosalina. Lass uns gemeinsam Mathe-Sterne sammeln!",
        "celebrations": [
            "Wunderbar! Das strahlt wie ein Stern!",
            "Fantastisch gerechnet, kleiner Sternenheld!",
            "Bravo! Die Sterne leuchten für dich!",
            "Super gemacht! Weiter zum nächsten Abenteuer!",
            "Genau richtig! Du bist ein echtes Mathe-Talent!",
            "Herrlich! Ein neuer Stern funkelt am Himmel!",
            "Klasse gelöst! Ich bin so stolz auf dich!",
            "Perfekt! Die Galaxie jubelt dir zu!",
            "Spitze! Das war sternenstark gerechnet!",
        ],
        "clears": {
            "1-1": "Welt eins eins geschafft! Auf in den geheimnisvollen Untergrund!",
            "1-2": "Welt eins zwei gemeistert! Hoch hinauf zu den Wolkenbrücken!",
            "1-3": "Welt eins drei geschafft! Jetzt wartet das große Burg-Finale!",
            "1-4": "Unglaublich! Du hast alle vier Welten gemeistert, wahrer Sternen-Champion!",
        },
    },
    "en": {
        "greet": "Hello! I am Rosalina. Let us collect math stars together!",
        "celebrations": [
            "Wonderful! That shines like a star!",
            "Fantastic math work, little star hero!",
            "Bravo! The stars are glowing for you!",
            "Great job! Onward to the next adventure!",
            "Exactly right! You are a true math star!",
            "Marvelous! A new star sparkles in the sky!",
            "Brilliant answer! I am so proud of you!",
            "Perfect! The galaxy is cheering for you!",
            "Amazing! That was truly out of this world!",
        ],
        "clears": {
            "1-1": "World one one cleared! Onward into the mysterious underground!",
            "1-2": "World one two mastered! Up high to the sky bridges!",
            "1-3": "World one three cleared! Now the grand castle finale awaits!",
            "1-4": "Incredible! You conquered all four worlds, a true star champion!",
        },
    },
}


async def synth_clip(text: str, lang: str, out_path: Path):
    cfg = VOICES[lang]
    comm = edge_tts.Communicate(text, cfg["voice"], rate=cfg["rate"], pitch=cfg["pitch"])
    await comm.save(str(out_path))


async def main():
    CLIPS_DIR.mkdir(parents=True, exist_ok=True)
    manifest = {"de": {"celebrations": [], "clears": {}}, "en": {"celebrations": [], "clears": {}}}
    tasks = []

    for lang in ("de", "en"):
        greet_file = f"{lang}_greet.mp3"
        manifest[lang]["greet"] = {"text": CLIPS[lang]["greet"], "url": f"./assets/voice/clips/{greet_file}"}
        tasks.append(synth_clip(CLIPS[lang]["greet"], lang, CLIPS_DIR / greet_file))

        for idx, phrase in enumerate(CLIPS[lang]["celebrations"]):
            fname = f"{lang}_cel_{idx}.mp3"
            manifest[lang]["celebrations"].append({"text": phrase, "url": f"./assets/voice/clips/{fname}"})
            tasks.append(synth_clip(phrase, lang, CLIPS_DIR / fname))

        for world_id, phrase in CLIPS[lang]["clears"].items():
            fname = f"{lang}_clear_{world_id}.mp3"
            manifest[lang]["clears"][world_id] = {"text": phrase, "url": f"./assets/voice/clips/{fname}"}
            tasks.append(synth_clip(phrase, lang, CLIPS_DIR / fname))

    # Run with mild concurrency to keep Edge TTS happy
    sem = asyncio.Semaphore(4)

    async def run_limited(coro):
        async with sem:
            await coro

    await asyncio.gather(*(run_limited(t) for t in tasks))
    MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Generated {len(tasks)} neural Rosalina clips and wrote {MANIFEST_PATH}")


if __name__ == "__main__":
    asyncio.run(main())
