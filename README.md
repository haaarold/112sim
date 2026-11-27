# 112-belsimulator voor reanimatie

Oefen het bellen van 112 bij een reanimatie. Je toetst zelf 1-1-2 in, geeft de 112-centralist eerst de plaats van het noodgeval en daarna de hulpdienst, wordt doorverbonden met de Meldkamer Ambulancezorg (die het adres nog eens controleert) en krijgt aan het eind een score op vijf leerpunten:

1. Locatie als eerste doorgegeven (aan 112 en aan de MKA)
2. Direct de juiste hulpdienst (ambulance) gevraagd
3. Bewustzijn en ademhaling helder gemeld
4. Telefoon op luidspreker en gestart met borstcompressies
5. Niet zelf opgehangen voordat de centralist dat zei

## Spreken

In Chrome, Edge en Safari kan de cursist zijn antwoorden hardop inspreken. Zodra de centralist klaar is met praten, luistert de telefoon (spraakherkenning van de browser, `nl-NL`). Het antwoord wordt herkend aan kernwoorden (bijvoorbeeld "Kerkstraat", "ambulance", "ademt niet normaal", "luidspreker") en gekoppeld aan het best passende antwoord. Verstaat de app het niet, dan vraagt de centralist om het te herhalen. Met "Liever klikken" of "Toon antwoordopties" kies je alsnog een antwoord. Werkt de microfoon niet, dan schakelt de app vanzelf over op klikken.

De browser vraagt bij het bellen toestemming voor de microfoon. Op een telefoon (Android, iPhone) tik je per antwoord op de microfoon; op een computer luistert de app vanzelf. Lukt het niet, dan toont de app waarom (geen toegang, niets gehoord, geen verbinding) en kun je altijd een antwoord aanklikken. Chrome stuurt de spraak voor herkenning naar Google.

## Geluid

- Toetstonen (DTMF) bij het intoetsen, een overgaantoon en een ophangtoon (Web Audio).
- De centralist spreekt met vooraf opgenomen zinnen (`audio/`), opgenomen met een Nederlandse neurale stem (standaard Microsoft Maarten, zie hieronder). Ontbreekt een opname, dan valt de app terug op de natuurlijkste Nederlandse browserstem.
- Tijdens het reanimeren tikt een metronoom op 110 per minuut.
- Met de luidsprekerknop rechtsboven in de telefoon zet je het geluid uit of aan.

## Gebruiken

Open `index.html` in een browser, of zet GitHub Pages aan voor deze repository. Er is geen buildstap nodig om het te draaien; React, Tailwind en Babel komen van een CDN.

## Aanpassen

De app staat in één React-component: `src/Simulator112.jsx`. Na een wijziging bouw je `index.html` opnieuw met:

```sh
python3 build.py
```

### Stem van de centralist

De zinnen worden opgenomen door de workflow **Stem opnemen** (`.github/workflows/stem.yml`). Die draait vanzelf als je een zin in `src/Simulator112.jsx` wijzigt, en neemt alles op met Microsoft-stemmen: de 112-centralist is `nl-NL-FennaNeural`, de centralist van de meldkamer ambulancezorg `nl-NL-MaartenNeural`. Daarna commit hij de mp3's en wordt GitHub Pages bijgewerkt.

Andere stemmen kiezen: ga naar **Actions > Stem opnemen > Run workflow** en vul de motor en beide stemmen in.

| Motor | Sleutel nodig | Voorbeeldstemmen |
|---|---|---|
| `edge` | nee | `nl-NL-MaartenNeural` (man), `nl-NL-FennaNeural`, `nl-NL-ColetteNeural` (vrouw) |
| `azure` | `AZURE_SPEECH_KEY` + `AZURE_SPEECH_REGION` | dezelfde als edge |
| `google` | `GOOGLE_TTS_API_KEY` | `nl-NL-Chirp3-HD-Charon`, `nl-NL-Wavenet-B` |
| `elevenlabs` | `ELEVENLABS_API_KEY` | voice-id uit je ElevenLabs-account |

Sleutels zet je als repository secret (Settings > Secrets and variables > Actions).

Zelf lokaal opnemen kan ook:

```sh
pip install edge-tts
python3 tools/genereer_stem.py --motor edge --stem nl-NL-FennaNeural
```

Het script bouwt daarna `index.html` opnieuw. Elke opname krijgt een bestandsnaam op basis van de inhoud, zodat browsers nooit een oude stem uit de cache spelen. De offline Piper-stemmen (`--motor piper`) werken ook nog.
