# 112-belsimulator voor reanimatie

Oefen het bellen van 112 bij een reanimatie. Je toetst zelf 1-1-2 in, geeft de 112-centralist eerst de plaats van het noodgeval en daarna de hulpdienst, wordt doorverbonden met de Meldkamer Ambulancezorg (die het adres nog eens controleert) en krijgt aan het eind een score op vijf leerpunten:

1. Locatie als eerste doorgegeven (aan 112 en aan de MKA)
2. Direct de juiste hulpdienst (ambulance) gevraagd
3. Bewustzijn en ademhaling helder gemeld
4. Telefoon op luidspreker en gestart met borstcompressies
5. Niet zelf opgehangen voordat de centralist dat zei

## Spreken

In Chrome, Edge en Safari kan de cursist zijn antwoorden hardop inspreken. Zodra de centralist klaar is met praten, luistert de telefoon (spraakherkenning van de browser, `nl-NL`). Het antwoord wordt herkend aan kernwoorden (bijvoorbeeld "Kerkstraat", "ambulance", "ademt niet normaal", "luidspreker") en gekoppeld aan het best passende antwoord. Verstaat de app het niet, dan vraagt de centralist om het te herhalen. Met "Liever klikken" of "Toon antwoordopties" kies je alsnog een antwoord. Werkt de microfoon niet, dan schakelt de app vanzelf over op klikken.

De browser vraagt de eerste keer toestemming voor de microfoon. Chrome stuurt de spraak voor herkenning naar Google.

## Geluid

- Toetstonen (DTMF) bij het intoetsen, een overgaantoon en een ophangtoon (Web Audio).
- De centralist spreekt met vooraf opgenomen zinnen (`audio/`), gemaakt met de Nederlandse neurale Piper-stem *ronnie* (CC0). Ontbreekt een opname, dan valt de app terug op de natuurlijkste Nederlandse browserstem.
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
python3 tools/genereer_stem.py pad/naar/nl_NL-ronnie-medium.onnx
python3 build.py
```

De stem `nl_NL-ronnie-medium` staat in [de sherpa-onnx TTS-modellen](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models). Een andere Nederlandse stem is `nl_NL-pim-medium`.
