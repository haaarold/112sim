#!/usr/bin/env python3
"""Neemt alle zinnen van de centralist vooraf op met een Nederlandse Piper-stem.

Gebruik:
  pip install piper-tts
  # stem downloaden (CC0): https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-nl_NL-ronnie-medium.tar.bz2
  python3 tools/genereer_stem.py pad/naar/nl_NL-ronnie-medium.onnx

Schrijft audio/<hash van de opname>.mp3 en src/stem.json (tekst -> bestand). Draai daarna build.py.
Nodig: piper en ffmpeg op het pad.
"""
import hashlib, json, re, subprocess, sys, tempfile
from pathlib import Path

root = Path(__file__).resolve().parent.parent
jsx = (root / "src" / "Simulator112.jsx").read_text(encoding="utf-8")

zinnen = []
zinnen += re.findall(r'^    tekst: "((?:[^"\\]|\\.)*)",$', jsx, re.M)       # vragen van de centralist
zinnen += re.findall(r'reactie: "((?:[^"\\]|\\.)*)"', jsx)                   # reacties op je antwoord
zinnen += re.findall(r'^const SLOT = "((?:[^"\\]|\\.)*)";', jsx, re.M)       # afsluiting
zinnen += re.findall(r'^const HERHAAL = "((?:[^"\\]|\\.)*)";', jsx, re.M)    # niet verstaan
zinnen = list(dict.fromkeys(zinnen))

# Uitspraak: zo zegt een centralist het hardop.
UITSPRAAK = [
    (r"\b112\b", "één, één, twee"),
    (r"\bAED\b", "aa ee dee"),
    (r"vijf à zes", "vijf tot zes"),
]

def uitgesproken(t):
    for patroon, vervang in UITSPRAAK:
        t = re.sub(patroon, vervang, t)
    return t.replace("‘", "").replace("’", "")

model = sys.argv[1]
uit = root / "audio"
uit.mkdir(exist_ok=True)
for oud in uit.glob("*.mp3"):
    oud.unlink()
manifest = {}
with tempfile.TemporaryDirectory() as tmp:
    for z in zinnen:
        wav = Path(tmp) / "z.wav"
        mp3 = Path(tmp) / "z.mp3"
        subprocess.run(["piper", "-m", model, "-f", str(wav), "--length_scale", "0.95", "--sentence_silence", "0.25"],
                       input=uitgesproken(z).encode(), check=True, capture_output=True)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-ac", "1", "-b:a", "48k", str(mp3)], check=True)
        # Naam volgt uit de inhoud: een nieuwe opname krijgt een nieuwe naam, zodat geen browser een oude versie uit de cache speelt.
        naam = hashlib.sha1(mp3.read_bytes()).hexdigest()[:12] + ".mp3"
        mp3.replace(uit / naam)
        manifest[z] = "audio/" + naam
(root / "src" / "stem.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
print(f"{len(manifest)} zinnen opgenomen")
