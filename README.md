# 112-belsimulator voor reanimatie

Oefen het bellen van 112 bij een reanimatie. Je toetst zelf 1-1-2 in, voert het gesprek met de centralist van de Meldkamer Ambulancezorg en krijgt aan het eind een score op vijf leerpunten:

1. Direct de juiste hulpdienst (ambulance) gevraagd
2. Exacte locatie als eerste doorgegeven
3. Bewustzijn en ademhaling helder gemeld
4. Telefoon op luidspreker en gestart met borstcompressies
5. Niet zelf opgehangen voordat de centralist dat zei

## Geluid

- Toetstonen (DTMF) bij het intoetsen, een overgaantoon en een ophangtoon (Web Audio).
- De centralist spreekt met vooraf opgenomen zinnen (`audio/`), gemaakt met de Nederlandse neurale Piper-stem *pim* (CC0). Ontbreekt een opname, dan valt de app terug op de natuurlijkste Nederlandse browserstem.
- Tijdens het reanimeren tikt een metronoom op 110 per minuut.
- Met de luidsprekerknop rechtsboven in de telefoon zet je het geluid uit of aan.

## Gebruiken

Open `index.html` in een browser, of zet GitHub Pages aan voor deze repository. Er is geen buildstap nodig om het te draaien; React, Tailwind en Babel komen van een CDN.

## Aanpassen

De app staat in één React-component: `src/Simulator112.jsx`. Na een wijziging bouw je `index.html` opnieuw met:

```sh
python3 build.py
```

### Zinnen opnieuw opnemen

Pas je een zin van de centralist aan, neem de stem dan opnieuw op (vereist `piper-tts` en `ffmpeg`):

```sh
python3 tools/genereer_stem.py pad/naar/nl_NL-pim-medium.onnx
python3 build.py
```

De stem `nl_NL-pim-medium` staat in [de sherpa-onnx TTS-modellen](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models). Een andere Nederlandse stem is `nl_NL-ronnie-medium`.
