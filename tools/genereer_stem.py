#!/usr/bin/env python3
"""Neemt alle zinnen van de centralist vooraf op als mp3.

Kies een stemmotor met --motor:

  edge        Microsoft neurale stemmen, gratis en zonder sleutel (pip install edge-tts).
              Stemmen: nl-NL-MaartenNeural (man), nl-NL-FennaNeural, nl-NL-ColetteNeural (vrouw).
              Standaard: 112-centralist Fenna, MKA-centralist Maarten.
                python3 tools/genereer_stem.py --motor edge --stem nl-NL-MaartenNeural --stem-112 nl-NL-FennaNeural

  azure       Azure AI Speech, dezelfde stemmen als edge, officieel met sleutel.
              Omgevingsvariabelen: AZURE_SPEECH_KEY, AZURE_SPEECH_REGION (bijv. westeurope).
                python3 tools/genereer_stem.py --motor azure --stem nl-NL-MaartenNeural

  google      Google Cloud Text-to-Speech. Omgevingsvariabele: GOOGLE_TTS_API_KEY.
                python3 tools/genereer_stem.py --motor google --stem nl-NL-Chirp3-HD-Charon

  elevenlabs  ElevenLabs (meertalig model). Omgevingsvariabele: ELEVENLABS_API_KEY.
              --stem is de voice-id uit je ElevenLabs-account.
                python3 tools/genereer_stem.py --motor elevenlabs --stem <voice-id>

  piper       Offline Piper-stem (pip install piper-tts, ffmpeg nodig). --stem is het pad naar het .onnx-model.

Schrijft audio/<hash van de opname>.mp3 en src/stem.json (tekst -> bestand), en bouwt daarna index.html.
De bestandsnaam volgt uit de opname zelf, zodat browsers nooit een oude versie uit de cache spelen.
"""
import argparse, asyncio, base64, hashlib, json, os, re, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path

root = Path(__file__).resolve().parent.parent
jsx = (root / "src" / "Simulator112.jsx").read_text(encoding="utf-8")

# Elke zin hoort bij een centralist: "112" (de eerste aanname) of de MKA (na het doorverbinden).
# Zinnen van 112 krijgen in stem.json de sleutel "112|<tekst>", zodat beide centralisten een eigen stem hebben.
zinnen = []  # (sleutel, tekst, wie)
blokken = list(re.finditer(r'^    wie: "([^"]+)",$', jsx, re.M))
einde_stappen = jsx.index("\n];", blokken[0].start())
for i, b in enumerate(blokken):
    stuk = jsx[b.end(): blokken[i + 1].start() if i + 1 < len(blokken) else einde_stappen]
    wie = "112" if b.group(1) == "112" else "mka"
    teksten = re.findall(r'^    tekst: "((?:[^"\\]|\\.)*)",$', stuk, re.M) + re.findall(r'reactie: "((?:[^"\\]|\\.)*)"', stuk)
    for z in teksten:
        zinnen.append((("112|" if wie == "112" else "") + z, z, wie))
slot = re.findall(r'^const SLOT = "((?:[^"\\]|\\.)*)";', jsx, re.M)[0]
herhaal = re.findall(r'^const HERHAAL = "((?:[^"\\]|\\.)*)";', jsx, re.M)[0]
zinnen += [(slot, slot, "mka"), (herhaal, herhaal, "mka"), ("112|" + herhaal, herhaal, "112")]
zinnen = list({k: (k, z, w) for k, z, w in zinnen}.values())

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


def post(url, data, headers):
    req = urllib.request.Request(url, data=data, headers=headers, method="POST")
    for poging in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except Exception:
            if poging == 3:
                raise
            time.sleep(2 ** poging)


def ssml(tekst, stem, snelheid):
    tekst = tekst.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    return (f'<speak version="1.0" xml:lang="nl-NL"><voice name="{stem}">'
            f'<prosody rate="{snelheid}">{tekst}</prosody></voice></speak>')


def met_edge(tekst, stem, snelheid):
    import edge_tts  # pip install edge-tts

    async def go():
        data = b""
        async for stuk in edge_tts.Communicate(tekst, stem, rate=snelheid).stream():
            if stuk["type"] == "audio":
                data += stuk["data"]
        return data

    for poging in range(4):
        try:
            return asyncio.run(go())
        except Exception:
            if poging == 3:
                raise
            time.sleep(2 ** poging)


def met_azure(tekst, stem, snelheid):
    sleutel, regio = os.environ["AZURE_SPEECH_KEY"], os.environ["AZURE_SPEECH_REGION"]
    return post(f"https://{regio}.tts.speech.microsoft.com/cognitiveservices/v1",
                ssml(tekst, stem, snelheid).encode(),
                {"Ocp-Apim-Subscription-Key": sleutel, "Content-Type": "application/ssml+xml",
                 "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3", "User-Agent": "112sim"})


def met_google(tekst, stem, snelheid):
    sleutel = os.environ["GOOGLE_TTS_API_KEY"]
    rate = 1 + int(snelheid.rstrip("%")) / 100
    body = {"input": {"text": tekst}, "voice": {"languageCode": "nl-NL", "name": stem},
            "audioConfig": {"audioEncoding": "MP3", "speakingRate": rate}}
    antwoord = post(f"https://texttospeech.googleapis.com/v1/text:synthesize?key={sleutel}",
                    json.dumps(body).encode(), {"Content-Type": "application/json"})
    return base64.b64decode(json.loads(antwoord)["audioContent"])


def met_elevenlabs(tekst, stem, snelheid):
    sleutel = os.environ["ELEVENLABS_API_KEY"]
    body = {"text": tekst, "model_id": "eleven_multilingual_v2", "language_code": "nl"}
    return post(f"https://api.elevenlabs.io/v1/text-to-speech/{stem}?output_format=mp3_44100_64",
                json.dumps(body).encode(), {"xi-api-key": sleutel, "Content-Type": "application/json"})


def met_piper(tekst, stem, snelheid):
    with tempfile.TemporaryDirectory() as tmp:
        wav, mp3 = Path(tmp) / "z.wav", Path(tmp) / "z.mp3"
        subprocess.run(["piper", "-m", stem, "-f", str(wav), "--length_scale", "0.95", "--sentence_silence", "0.25"],
                       input=tekst.encode(), check=True, capture_output=True)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-ac", "1", "-b:a", "48k", str(mp3)], check=True)
        return mp3.read_bytes()


MOTOREN = {"edge": met_edge, "azure": met_azure, "google": met_google, "elevenlabs": met_elevenlabs, "piper": met_piper}
STANDAARD_STEM = {"edge": "nl-NL-MaartenNeural", "azure": "nl-NL-MaartenNeural", "google": "nl-NL-Chirp3-HD-Charon"}
STANDAARD_STEM_112 = {"edge": "nl-NL-FennaNeural", "azure": "nl-NL-FennaNeural", "google": "nl-NL-Chirp3-HD-Aoede"}

ap = argparse.ArgumentParser(description="Neem de zinnen van de centralist op.")
ap.add_argument("--motor", choices=MOTOREN, default="edge")
ap.add_argument("--stem", help="stem van de MKA-centralist (naam of id, zie boven)")
ap.add_argument("--stem-112", help="stem van de 112-centralist (standaard: --stem-112 uit STANDAARD_STEM_112, anders dezelfde als --stem)")
ap.add_argument("--snelheid", default="+0%", help="spreektempo, bijv. +5%% of -5%% (edge, azure, google)")
args = ap.parse_args()
stem = args.stem or STANDAARD_STEM.get(args.motor)
if not stem:
    sys.exit(f"Geef --stem op voor motor {args.motor}.")
stem_112 = args.stem_112 or STANDAARD_STEM_112.get(args.motor) or stem
stemmen = {"mka": stem, "112": stem_112}

opnames = {}
for i, (sleutel, z, wie) in enumerate(zinnen, 1):
    data = MOTOREN[args.motor](uitgesproken(z), stemmen[wie], args.snelheid)
    if not data:
        sys.exit(f"Geen audio ontvangen voor: {z}")
    opnames[sleutel] = data
    print(f"[{i}/{len(zinnen)}] {wie}: {z[:60]}")

# Pas als alles gelukt is, de oude opnames vervangen.
uit = root / "audio"
uit.mkdir(exist_ok=True)
for oud in uit.glob("*.mp3"):
    oud.unlink()
manifest = {}
for z, data in opnames.items():
    naam = hashlib.sha1(data).hexdigest()[:12] + ".mp3"
    (uit / naam).write_bytes(data)
    manifest[z] = "audio/" + naam
(root / "src" / "stem.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
(root / "src" / "stem-info.txt").write_text(f"{args.motor} 112={stem_112} MKA={stem} {args.snelheid}\n", encoding="utf-8")
print(f"{len(manifest)} zinnen opgenomen met {args.motor}: 112={stem_112}, MKA={stem}")
subprocess.run([sys.executable, str(root / "build.py")], check=True)
