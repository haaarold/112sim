// 112-belsimulator voor reanimatie: één React-component, Tailwind CSS voor de opmaak.
const { useState, useEffect, useRef } = React;

const ADRES = "Kerkstraat 14 in Utrecht";

// Elke stap: wat de centralist zegt, en de antwoordopties.
// uitkomst: "goed" = door naar volgende stap, "fout" = centralist corrigeert en je probeert opnieuw,
// "ophangen" = je verbreekt de verbinding (gesprek eindigt).
const STAPPEN = [
  {
    wie: "112",
    tekst: "112, wat is de plaats van het noodgeval?",
    punt: 0,
    opties: [
      { tekst: "Utrecht, Kerkstraat 14.", uitkomst: "goed", reactie: "Utrecht, Kerkstraat 14." },
      { tekst: "Er ligt hier een man, hij was net nog aan het lopen en toen viel hij ineens, ik weet niet wat er is…", uitkomst: "fout", reactie: "Ik hoor dat het ernstig is. Ik heb eerst de plaats nodig. In welke plaats en straat bent u?" },
      { tekst: "Ik heb een ambulance nodig, snel!", uitkomst: "fout", reactie: "Ik verbind u zo door. Eerst: in welke plaats is het noodgeval?" },
      { tekst: "Ergens in het centrum, ik weet het niet precies.", uitkomst: "fout", reactie: "Kijkt u even om u heen. Ziet u een plaatsnaam, een straatnaambord of een huisnummer?" },
    ],
  },
  {
    wie: "112",
    tekst: "Welke hulpdienst heeft u nodig: politie, brandweer of ambulance?",
    punt: 1,
    opties: [
      { tekst: "Ambulance.", uitkomst: "goed", reactie: "Ik verbind u door met de meldkamer ambulancezorg. Blijft u aan de lijn." },
      { tekst: "Politie en ambulance, snel!", uitkomst: "fout", reactie: "Voor iemand die onwel is, heeft u de ambulance nodig. Klopt het dat het om een ambulance gaat?" },
      { tekst: "Brandweer, iemand is in elkaar gezakt.", uitkomst: "fout", reactie: "Voor iemand die in elkaar is gezakt, heeft u de ambulance nodig. Wilt u een ambulance?" },
      { tekst: "Ik hang op, ik moet gaan reanimeren!", uitkomst: "ophangen" },
    ],
  },
  {
    wie: "Meldkamer Ambulancezorg",
    tekst: "Meldkamer Ambulancezorg. Wat is het exacte adres van het noodgeval?",
    punt: 0,
    opties: [
      { tekst: `${ADRES}. Een man is bewusteloos.`, uitkomst: "goed", reactie: "Kerkstraat 14, Utrecht. Ik heb het adres. Ik stel u nu een paar korte vragen." },
      { tekst: "Dat heb ik net al gezegd!", uitkomst: "fout", reactie: "Ik controleer het adres zelf, zodat de ambulance meteen naar de goede plek rijdt. Wat is het adres?" },
      { tekst: "Er is een man van een jaar of zestig in elkaar gezakt, hij had net boodschappen gedaan en…", uitkomst: "fout", reactie: "Ik heb eerst het adres nodig, dan kan ik direct een ambulance sturen. Waar bent u precies?" },
    ],
  },
  {
    wie: "Meldkamer Ambulancezorg",
    tekst: "Reageert de man als u hem aanspreekt en aan zijn schouders schudt? En ademt hij normaal?",
    punt: 2,
    opties: [
      { tekst: "Nee, hij reageert niet en ademt niet normaal. Alleen af en toe een snik.", uitkomst: "goed", reactie: "Dat is geen normale ademhaling. Ik stuur de ambulance met spoed." },
      { tekst: "Hij ademt een beetje, ik hoor af en toe een zucht.", uitkomst: "fout", reactie: "Af en toe een zucht of snik is géén normale ademhaling. Kijk tien seconden naar zijn borstkas: gaat die rustig en regelmatig op en neer?" },
      { tekst: "Dat weet ik niet, ik durf hem niet aan te raken.", uitkomst: "fout", reactie: "U doet hem geen pijn. Schud aan zijn schouders en roep luid: ‘Meneer, gaat het?’ Reageert hij?" },
    ],
  },
  {
    wie: "Meldkamer Ambulancezorg",
    tekst: "Zet uw telefoon op de luidspreker en leg hem naast u. Begin nu met reanimeren: 30 keer borstcompressies, dan 2 keer beademen. Is er iemand die een AED kan halen?",
    punt: 3,
    opties: [
      { tekst: "Telefoon staat op de luidspreker, ik begin met drukken. Tegen een omstander: ‘U daar, haal de AED!’", uitkomst: "goed", luidspreker: true, reactie: "Goed zo. Druk midden op de borst, vijf à zes centimeter diep, ongeveer twee keer per seconde. Ik tel met u mee." },
      { tekst: "Ik houd de telefoon tegen mijn oor en druk met één hand.", uitkomst: "fout", reactie: "Zet de telefoon op de luidspreker en leg hem naast u. U heeft beide handen nodig om goed te drukken." },
      { tekst: "Ik ga eerst zelf de AED zoeken.", uitkomst: "fout", reactie: "Nee, blijf bij hem en begin met drukken. Laat iemand anders de AED halen. Ik alarmeer ook burgerhulpverleners in de buurt." },
      { tekst: "Ik wacht liever tot de ambulance er is, ik wil niets verkeerd doen.", uitkomst: "fout", reactie: "Niets doen is het enige wat verkeerd kan. Ik help u. Zet de telefoon op de luidspreker en begin met drukken." },
    ],
  },
  {
    wie: "Meldkamer Ambulancezorg",
    tekst: "De ambulance is onderweg en burgerhulpverleners met een AED zijn gealarmeerd. Blijf reanimeren. Hang niet op, ik blijf bij u aan de lijn.",
    punt: 4,
    opties: [
      { tekst: "Oké, ik ga door en blijf aan de lijn.", uitkomst: "goed", reactie: "Heel goed. Blijf doorgaan tot de AED er is of de ambulance het overneemt." },
      { tekst: "Dank u wel, dan hang ik nu op.", uitkomst: "ophangen" },
      { tekst: "Ik stop even met drukken om te kijken of hij weer ademt.", uitkomst: "fout", reactie: "Niet stoppen om te controleren. Ga door met drukken tot de AED er is of het ambulancepersoneel het overneemt." },
    ],
  },
];

const LEERPUNTEN = [
  "Locatie als eerste doorgegeven (aan 112 en aan de MKA)",
  "Direct de juiste hulpdienst (ambulance) gevraagd",
  "Bewustzijn en ademhaling helder gemeld",
  "Telefoon op luidspreker en gestart met borstcompressies",
  "Niet zelf opgehangen voordat de centralist dat zei",
];

// Spraakherkenning: per stap de patronen die een gesproken antwoord koppelen aan een antwoordoptie.
// Volgorde telt: het eerste patroon dat past, wint. [index van de optie, patroon]
const HERKENNING = [
  [[0, /kerkstraat|utrecht/], [2, /ambulance|ziekenwagen|ambu/], [3, /centrum|weet (het |ik )?niet|geen idee/], [1, /.{25,}/]],
  [[3, /hang.*op|ophang/], [1, /politie/], [2, /brandweer/], [0, /ambulance|ziekenwagen|ambu/]],
  [[0, /kerkstraat|veertien|\b14\b/], [1, /gezegd|verteld|al door/], [2, /.{15,}/]],
  [[2, /weet (ik |het )?niet|durf|geen idee/], [0, /niet normaal|geen (normale )?adem|ademt niet|adem\w* niet|snik|snak|gasp|reageert niet|niet bij bewustzijn|bewusteloos/], [1, /adem|zucht|beetje/]],
  [[3, /wacht|niets verkeerd|durf/], [2, /(zelf|ik ga|ik haal|ik zoek).*(aed|a\.?e\.?d|defibrillator)/], [0, /luidspreker|speaker/], [1, /druk|reanim|compressie|oor/]],
  [[1, /hang.*op|ophang|doei/], [2, /stop|even kijken|controleer|kijk\w* of/], [0, /door|blijf|lijn|oké|okay|\bok\b|\bja\b|goed|prima/]],
];

const HERHAAL = "Ik verstond u niet goed. Kunt u dat herhalen?";

function herken(stapIndex, zinnen) {
  for (const zin of zinnen) {
    const t = zin.toLowerCase();
    for (const [optie, patroon] of HERKENNING[stapIndex] || []) {
      if (patroon.test(t)) return optie;
    }
  }
  return -1;
}

const IS_MOBIEL = typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

// In-app browsers (Android WebView, bijv. als je een link opent vanuit een app) geven geen toegang tot de microfoon.
const IN_APP = typeof navigator !== "undefined" && /; wv\)|FBAN|FBAV|Instagram|Line\//i.test(navigator.userAgent);

const SpraakHerkenning = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);

const SLOT = "De ambulance is gearriveerd, de ambulanceverpleegkundigen nemen het van u over. U heeft het heel goed gedaan. U mag nu ophangen.";

// ---------- Geluid: Web Audio voor tonen, spraaksynthese (nl-NL) voor de centralist ----------
const DTMF = {
  "1": [697, 1209], "2": [697, 1336], "3": [697, 1477],
  "4": [770, 1209], "5": [770, 1336], "6": [770, 1477],
  "7": [852, 1209], "8": [852, 1336], "9": [852, 1477],
  "*": [941, 1209], "0": [941, 1336], "#": [941, 1477],
};

const geluid = {
  ctx: null,
  aan: true,
  stem: null,
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    this.voorladen();
    if (!this.stem && window.speechSynthesis) {
      const kies = () => {
        // Neurale/online stemmen klinken het natuurlijkst (bijv. Microsoft Fenna Online (Natural), Google Nederlands).
        const nl = window.speechSynthesis.getVoices().filter((v) => v.lang && v.lang.replace("_", "-").startsWith("nl"));
        const punten = (v) =>
          (/natural|neural|online|premium|enhanced/i.test(v.name) ? 4 : 0) +
          (/google/i.test(v.name) ? 2 : 0) +
          (v.lang.replace("_", "-") === "nl-NL" ? 1 : 0);
        this.stem = nl.sort((a, b) => punten(b) - punten(a))[0] || null;
      };
      kies();
      window.speechSynthesis.onvoiceschanged = kies;
    }
  },
  toon(freqs, start, duur, volume = 0.12) {
    if (!this.aan || !this.ctx) return;
    const t0 = this.ctx.currentTime + start;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.01);
    gain.gain.setValueAtTime(volume, t0 + duur - 0.02);
    gain.gain.linearRampToValueAtTime(0, t0 + duur);
    gain.connect(this.ctx.destination);
    freqs.forEach((f) => {
      const osc = this.ctx.createOscillator();
      osc.frequency.value = f;
      osc.connect(gain);
      osc.start(t0);
      osc.stop(t0 + duur);
    });
  },
  toets(k) { this.toon(DTMF[k] || [0], 0, 0.14); },
  // Europese kiestoon/overgaantoon: 425 Hz, 1 s aan, 4 s uit. Wij spelen één belsignaal.
  overgaan() { this.toon([425], 0.2, 1.0, 0.1); },
  // In gesprek / verbinding verbroken: korte 425 Hz-tonen
  ophangen() { [0, 0.5, 1.0].forEach((s) => this.toon([425], s, 0.25, 0.1)); },
  fout() { this.toon([480, 620], 0, 0.25, 0.08); },
  tik(zwaar) { this.toon([zwaar ? 1000 : 800], 0, 0.04, zwaar ? 0.08 : 0.05); },
  audio: null,
  // Laadt de vooraf opgenomen zinnen alvast, zodat ze direct afspelen.
  voorladen() {
    if (this.voorgeladen || typeof STEM === "undefined") return;
    this.voorgeladen = Object.values(STEM).map((src) => { const a = new Audio(src); a.preload = "auto"; return a; });
  },
  // Spreekt de tekst uit; roept klaar() aan als de zin af is.
  // Eerst de opgenomen stem (audio/*.mp3), anders de beste Nederlandse browserstem, anders alleen een pauze.
  spreek(tekst, wie, klaar) {
    const opname = typeof STEM !== "undefined" && ((wie === "112" && STEM["112|" + tekst]) || STEM[tekst]);
    if (this.aan && opname) {
      let klaarGemeld = false;
      const eenKeer = () => { if (!klaarGemeld) { klaarGemeld = true; klaar(); } };
      const a = new Audio(opname);
      this.audio = a;
      a.onended = eenKeer;
      a.onerror = () => { if (!klaarGemeld) { klaarGemeld = true; this.spreekBrowser(tekst, klaar); } };
      a.play().catch(() => a.onerror());
      return () => { klaarGemeld = true; a.pause(); };
    }
    return this.spreekBrowser(tekst, klaar);
  },
  spreekBrowser(tekst, klaar) {
    const schatting = Math.min(6000, 900 + tekst.length * 45);
    if (!this.aan || !window.speechSynthesis) {
      const t = setTimeout(klaar, this.aan ? schatting : Math.min(3000, 800 + tekst.length * 20));
      return () => clearTimeout(t);
    }
    let klaarGemeld = false;
    const eenKeer = () => { if (!klaarGemeld) { klaarGemeld = true; klaar(); } };
    const u = new SpeechSynthesisUtterance(tekst);
    u.lang = "nl-NL";
    if (this.stem) u.voice = this.stem;
    u.rate = 1.05;
    u.onend = eenKeer;
    u.onerror = eenKeer;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    // Vangnet: sommige browsers sturen geen onend
    const t = setTimeout(eenKeer, schatting + 4000);
    return () => { clearTimeout(t); };
  },
  stil() {
    if (this.audio) this.audio.pause();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  },
};

const MIC_TEKST = {
  onbekend: "Microfoon nog niet getest",
  vragen: "Toestemming vragen…",
  toegestaan: "Microfoon toegestaan",
  geweigerd: "Microfoon geblokkeerd",
  geen: "Deze browser geeft geen toegang tot de microfoon",
  fout: "Microfoon werkt niet",
};

function MicrofoonStatus({ status, detail, onVraag, compact }) {
  const kleur = status === "toegestaan" ? "text-[#5fe08f]" : status === "onbekend" || status === "vragen" ? "text-white/70" : "text-amber-200";
  return (
    <div className={`rounded-xl bg-white/5 px-3 py-2 text-[12px] leading-snug ${compact ? "" : "mt-3"}`}>
      <div className="flex items-center justify-between gap-2">
        <span className={kleur}>🎙 {MIC_TEKST[status]}</span>
        {status !== "toegestaan" && status !== "vragen" && (
          <button
            onClick={onVraag}
            className="shrink-0 rounded-full bg-white px-3 py-1 text-[12px] font-semibold text-[#0f1b33] active:scale-95"
          >
            Microfoon toestaan
          </button>
        )}
      </div>
      {detail && <div className="mt-1 text-white/60">{detail}</div>}
    </div>
  );
}

function fmt(s) {
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function Golf({ actief }) {
  return (
    <div className="flex items-end gap-[3px] h-5" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <span
          key={i}
          className={`w-[3px] rounded-full bg-sky-300 ${actief ? "golf" : ""}`}
          style={{ height: actief ? undefined : "4px", animationDelay: `${i * 0.11}s` }}
        />
      ))}
    </div>
  );
}

function Simulator112() {
  const [fase, setFase] = useState("kiezen"); // kiezen | overgaan | gesprek | einde
  const [nummer, setNummer] = useState("");
  const [schud, setSchud] = useState(false);
  const [sec, setSec] = useState(0);
  const [stap, setStap] = useState(0);
  const [log, setLog] = useState([]); // {van:'c'|'u', tekst}
  const [praat, setPraat] = useState(false);
  const [wachtOpKeuze, setWachtOpKeuze] = useState(false);
  const [fouten, setFouten] = useState([false, false, false, false, false]);
  const [opgehangen, setOpgehangen] = useState(false);
  const [luidspreker, setLuidspreker] = useState(false);
  const [alarmTijd, setAlarmTijd] = useState(null);
  const [magOphangen, setMagOphangen] = useState(false);
  const [uitgeprobeerd, setUitgeprobeerd] = useState([]);
  const scrollRef = useRef(null);
  const [geluidAan, setGeluidAan] = useState(true);
  const timers = useRef([]);
  const stoppers = useRef([]);
  const [spraak, setSpraak] = useState(!!SpraakHerkenning);
  const [luistert, setLuistert] = useState(false);
  const [tussentekst, setTussentekst] = useState("");
  const [spraakMelding, setSpraakMelding] = useState("");
  const [micStatus, setMicStatus] = useState("onbekend");
  const [micDetail, setMicDetail] = useState("");

  // Uitleg bij een geblokkeerde microfoon, met de exacte foutcode zodat je die kunt doorgeven.
  const blokkadeUitleg = (code) => {
    if (IN_APP) return `Je hebt deze pagina in een app geopend. Open hem in Chrome zelf: tik op ⋮ rechtsboven en kies "Openen in Chrome" (of kopieer het adres naar Chrome). Code: ${code}`;
    if (!window.isSecureContext) return `De pagina draait niet via https, dan blokkeert de browser de microfoon. Code: ${code}`;
    return `Chrome op Android: tik op het icoon links naast het adres (slotje of schuifjes) > Rechten of Site-instellingen > Microfoon > Toestaan. Staat het daar niet? Ga naar ⋮ > Instellingen > Site-instellingen > Microfoon, zet dat aan en haal deze site uit "Geblokkeerd". Controleer ook in Android-instellingen > Apps > Chrome > Rechten dat Microfoon is toegestaan. Code: ${code}`;
  };

  const vraagMicrofoon = () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicStatus("geen");
      setMicDetail(blokkadeUitleg(window.isSecureContext ? "geen-getUserMedia" : "geen-https"));
      return Promise.resolve(false);
    }
    setMicStatus("vragen");
    setMicDetail("");
    let klaar = false;
    const start = Date.now();
    // Komt er na 8 seconden geen antwoord (geen pop-up), dan zeggen we dat ook.
    const t = setTimeout(() => {
      if (!klaar) { setMicStatus("fout"); setMicDetail(blokkadeUitleg("geen-reactie")); }
    }, 8000);
    return navigator.mediaDevices.getUserMedia({ audio: true })
      .then((stroom) => {
        klaar = true; clearTimeout(t);
        stroom.getTracks().forEach((tr) => tr.stop());
        setMicStatus("toegestaan");
        setMicDetail(SpraakHerkenning ? "" : "De microfoon werkt, maar deze browser heeft geen spraakherkenning. Gebruik Chrome. Code: geen-SpeechRecognition");
        setSpraakMelding("");
        return true;
      })
      .catch((e) => {
        klaar = true; clearTimeout(t);
        const geweigerd = e && (e.name === "NotAllowedError" || e.name === "SecurityError");
        setMicStatus(geweigerd ? "geweigerd" : "fout");
        // Weigert de browser binnen een halve seconde, dan is er geen vraag getoond: de microfoon staat
        // dan voor alle sites uit in Chrome, of Chrome zelf mag de microfoon niet gebruiken van Android.
        const zonderVraag = geweigerd && Date.now() - start < 600 && IS_MOBIEL && !IN_APP;
        setMicDetail(
          e && e.name === "NotFoundError" ? `Er is geen microfoon gevonden. Code: ${e.name}`
          : zonderVraag ? `Chrome weigert de microfoon zonder het te vragen. Dan staat hij voor alle sites uit. 1) Chrome: ⋮ > Instellingen > Site-instellingen > Microfoon: zet "Sites kunnen vragen om je microfoon te gebruiken" aan. 2) Android: Instellingen > Apps > Chrome > Rechten > Microfoon: "Toestaan tijdens gebruik van de app". 3) Snelle instellingen (veeg van boven naar beneden): zet "Microfoontoegang" aan. Tik daarna opnieuw op Microfoon toestaan. Code: ${e.name}-direct`
          : blokkadeUitleg(e ? e.name : "onbekend")
        );
        return false;
      });
  };

  // Huidige toestemming uitlezen (als de browser dat ondersteunt).
  useEffect(() => {
    if (IN_APP) { setMicStatus("geen"); setMicDetail(blokkadeUitleg("in-app-browser")); return; }
    if (!navigator.permissions || !navigator.permissions.query) return;
    navigator.permissions.query({ name: "microphone" }).then((r) => {
      const zet = () => {
        if (r.state === "granted") { setMicStatus("toegestaan"); setMicDetail(""); }
        else if (r.state === "denied") { setMicStatus("geweigerd"); setMicDetail(blokkadeUitleg("denied")); }
      };
      zet();
      r.onchange = zet;
    }).catch(() => {});
  }, []);
  const [toonOpties, setToonOpties] = useState(false);
  const herkenner = useRef(null);
  const secRef = useRef(0);
  secRef.current = sec;

  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => { timers.current.forEach(clearTimeout); geluid.stil(); }, []);

  useEffect(() => {
    if (fase !== "gesprek") return;
    const t = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [fase]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [log, praat, wachtOpKeuze]);

  const wisselGeluid = () => {
    geluid.init();
    geluid.aan = !geluid.aan;
    if (!geluid.aan) geluid.stil();
    setGeluidAan(geluid.aan);
  };

  // Metronoom op 110 per minuut zolang je reanimeert (elke 30e tel iets zwaarder).
  useEffect(() => {
    if (!(luidspreker && fase === "gesprek") || !geluidAan) return;
    let tel = 0;
    const t = setInterval(() => { tel = (tel % 30) + 1; geluid.tik(tel === 30); }, 545);
    return () => clearInterval(t);
  }, [luidspreker, fase, geluidAan]);

  // wie: "112" of "Meldkamer Ambulancezorg"; beide centralisten hebben een eigen stem.
  const centralistZegt = (tekst, daarna, wie = "Meldkamer Ambulancezorg") => {
    setPraat(true);
    setWachtOpKeuze(false);
    setLog((l) => [...l, { van: "c", tekst }]);
    const stop = geluid.spreek(tekst, wie, () => {
      setPraat(false);
      daarna && daarna();
    });
    stoppers.current.push(stop);
  };

  const toets = (k) => {
    geluid.init();
    geluid.toets(k);
    if (nummer.length >= 6) return;
    setNummer((n) => n + k);
  };

  const bel = () => {
    geluid.init();
    if (nummer !== "112") {
      geluid.fout();
      setSchud(true);
      later(() => setSchud(false), 500);
      return;
    }
    setFase("overgaan");
    geluid.overgaan();
    if (spraak && micStatus !== "toegestaan") vraagMicrofoon();
    later(() => {
      setFase("gesprek");
      centralistZegt(STAPPEN[0].tekst, () => setWachtOpKeuze(true), STAPPEN[0].wie);
    }, 2600);
  };

  const stopLuisteren = () => {
    if (herkenner.current) {
      herkenner.current.onend = null;
      herkenner.current.onresult = null;
      herkenner.current.onerror = null;
      try { herkenner.current.abort(); } catch (e) {}
      herkenner.current = null;
    }
    setLuistert(false);
    setTussentekst("");
  };

  // Spraakherkenning. Op telefoons start luisteren pas na een tik (Android en iOS staan geen
  // automatische start toe); op een computer luistert de app vanzelf na de centralist.
  const luister = (doorTik) => {
    if (!SpraakHerkenning) return;
    if (herkenner.current) stopLuisteren();
    const rec = new SpraakHerkenning();
    rec.lang = "nl-NL";
    rec.interimResults = true;
    rec.maxAlternatives = 3;
    rec.continuous = false;
    herkenner.current = rec;
    let laatste = "";
    let verwerkt = false;
    const klaar = (zinnen) => {
      if (verwerkt) return;
      verwerkt = true;
      stopLuisteren();
      verwerkSpraak(zinnen);
    };
    rec.onresult = (e) => {
      const r = e.results[e.results.length - 1];
      laatste = r[0].transcript;
      setTussentekst(laatste);
      if (r.isFinal) klaar(Array.from(r).map((a) => a.transcript));
    };
    rec.onerror = (e) => {
      const meldingen = {
        "not-allowed": doorTik
          ? "Geen toegang tot de microfoon. Tik op het slotje naast het adres, zet Microfoon op Toestaan en probeer het opnieuw."
          : "Tik op de microfoon om je antwoord in te spreken.",
        "service-not-allowed": "Spraakherkenning is uitgeschakeld in deze browser. Kies je antwoord hieronder.",
        "audio-capture": "Er is geen microfoon gevonden. Kies je antwoord hieronder.",
        "network": "Geen verbinding met de spraakherkenning. Controleer je internet en tik opnieuw op de microfoon.",
        "no-speech": "Ik hoorde niets. Tik op de microfoon en spreek je antwoord in.",
        "language-not-supported": "Nederlandse spraakherkenning is niet beschikbaar. Kies je antwoord hieronder.",
      };
      if (e.error === "aborted") return;
      setSpraakMelding((meldingen[e.error] || "De spraakherkenning stopte. Tik opnieuw op de microfoon.") + ` (code: ${e.error})`);
      if (e.error === "not-allowed" && doorTik) { setMicStatus("geweigerd"); setMicDetail(blokkadeUitleg("speech-not-allowed")); }
      if (["service-not-allowed", "audio-capture", "language-not-supported"].includes(e.error) || (e.error === "not-allowed" && doorTik)) {
        setToonOpties(true);
      }
    };
    rec.onend = () => {
      // Android sluit soms af zonder 'definitief' resultaat: gebruik dan wat er wel verstaan is.
      if (!verwerkt && laatste) { klaar([laatste]); return; }
      if (herkenner.current === rec) herkenner.current = null;
      setLuistert(false);
    };
    try {
      rec.start();
      setLuistert(true);
      setSpraakMelding("");
    } catch (e) {
      herkenner.current = null;
      setLuistert(false);
      setSpraakMelding("Tik op de microfoon om je antwoord in te spreken.");
    }
  };

  const verwerkSpraak = (zinnen) => {
    const gezegd = zinnen[0].trim();
    const idx = herken(stap, zinnen);
    if (idx >= 0) {
      kies(STAPPEN[stap].opties[idx], idx, gezegd.charAt(0).toUpperCase() + gezegd.slice(1));
      return;
    }
    setWachtOpKeuze(false);
    setLog((l) => [...l, { van: "u", tekst: gezegd }]);
    later(() => centralistZegt(HERHAAL, () => setWachtOpKeuze(true), STAPPEN[stap].wie), 400);
  };

  // In spraakmodus luistert de telefoon vanzelf zodra de centralist klaar is met praten.
  useEffect(() => {
    if (spraak && wachtOpKeuze && fase === "gesprek" && stap < STAPPEN.length) { if (!IS_MOBIEL) later(() => luister(false), 250); }
    else stopLuisteren();
  }, [spraak, wachtOpKeuze, fase, stap]);

  const kies = (optie, idx, gezegd) => {
    const huidige = STAPPEN[stap];
    stopLuisteren();
    setWachtOpKeuze(false);
    setToonOpties(false);
    setLog((l) => [...l, { van: "u", tekst: gezegd || optie.tekst }]);

    if (optie.uitkomst === "ophangen") {
      later(() => beeindig(true), 700);
      return;
    }
    if (optie.uitkomst === "fout") {
      setFouten((f) => f.map((v, i) => (i === huidige.punt ? true : v)));
      setUitgeprobeerd((u) => [...u, idx]);
      later(() => centralistZegt(optie.reactie, () => setWachtOpKeuze(true), huidige.wie), 500);
      return;
    }
    if (optie.luidspreker) setLuidspreker(true);
    if (STAPPEN[stap].tekst.startsWith("Reageert")) setAlarmTijd(secRef.current);
    later(() => {
      centralistZegt(optie.reactie, () => {
        const volgende = stap + 1;
        setUitgeprobeerd([]);
        if (volgende < STAPPEN.length) {
          setStap(volgende);
          later(() => centralistZegt(STAPPEN[volgende].tekst, () => setWachtOpKeuze(true), STAPPEN[volgende].wie), 700);
        } else {
          setStap(volgende);
          later(() => centralistZegt(SLOT, () => setMagOphangen(true)), 2200);
        }
      }, huidige.wie);
    }, 500);
  };

  const stopAlles = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    stoppers.current.forEach((s) => s && s());
    stoppers.current = [];
    geluid.stil();
  };

  const beeindig = (teVroeg) => {
    stopAlles();
    stopLuisteren();
    geluid.ophangen();
    setPraat(false);
    setWachtOpKeuze(false);
    if (teVroeg) setOpgehangen(true);
    setFase("einde");
  };

  const opnieuw = () => {
    stopAlles();
    stopLuisteren();
    setFase("kiezen"); setNummer(""); setSec(0); setStap(0); setLog([]); setPraat(false);
    setWachtOpKeuze(false); setFouten([false, false, false, false, false]); setOpgehangen(false);
    setLuidspreker(false); setAlarmTijd(null); setMagOphangen(false); setUitgeprobeerd([]);
  };

  // Score per leerpunt: behaald als alle stappen van dat punt zijn doorlopen en in één keer goed gingen.
  const behaald = LEERPUNTEN.map((_, p) => {
    if (p === 4) return !opgehangen;
    const bereikt = STAPPEN.every((st, i) => st.punt !== p || stap > i);
    return bereikt && !fouten[p];
  });
  const score = behaald.filter(Boolean).length;

  const centralistNaam = (STAPPEN[stap] || STAPPEN[STAPPEN.length - 1]).wie;
  const reanimeren = luidspreker && fase === "gesprek";

  return (
    <div className="min-h-full w-full flex items-center justify-center py-6">
      <div className="relative w-full max-w-[380px] aspect-[9/19] max-h-[820px] min-h-[640px] rounded-[2.8rem] bg-[#0b1220] p-[10px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] ring-1 ring-white/10">
        <div className="relative h-full w-full overflow-hidden rounded-[2.2rem] bg-[#0f1b33] text-white flex flex-col">
          {/* statusbalk */}
          <div className="flex items-center justify-between px-6 pt-3 pb-1 text-[12px] font-semibold tabular-nums text-white/90">
            <span>15:32</span>
            <span className="absolute left-1/2 top-2 -translate-x-1/2 h-6 w-24 rounded-full bg-black" />
            <span className="flex items-center gap-2">
              <button
                onClick={wisselGeluid}
                aria-label={geluidAan ? "Geluid uitzetten" : "Geluid aanzetten"}
                title={geluidAan ? "Geluid uitzetten" : "Geluid aanzetten"}
                className="rounded-full px-1 text-[13px] leading-none text-white/80 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
              >
                {geluidAan ? "🔊" : "🔇"}
              </button>
              <span className="tracking-tighter">▂▄▆█</span>
              <span>4G</span>
            </span>
          </div>

          {fase === "kiezen" && (
            <div className="flex flex-1 flex-col px-6 pb-6">
              <div className="mt-3 rounded-2xl bg-white/10 p-3 text-[13px] leading-snug backdrop-blur">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-red-300">Wat je ziet</div>
                Op de stoep voor {ADRES.replace(" in ", ", ")} zakt een man in elkaar. Hij reageert niet en ademt niet normaal. Bel 112.
              </div>
              {SpraakHerkenning || IN_APP ? (
                <MicrofoonStatus status={micStatus} detail={micDetail} onVraag={vraagMicrofoon} />
              ) : null}
              <div className={`mt-6 flex h-14 items-center justify-center text-4xl font-light tracking-[0.2em] tabular-nums ${schud ? "schud text-red-300" : ""}`}>
                {nummer || <span className="text-white/25 text-xl tracking-normal">Voer nummer in</span>}
              </div>
              <div className="mt-auto grid grid-cols-3 gap-x-6 gap-y-4 px-2">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map((k) => (
                  <button
                    key={k}
                    onClick={() => toets(k)}
                    className="mx-auto flex h-[68px] w-[68px] items-center justify-center rounded-full bg-white/10 text-3xl font-light transition active:bg-white/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
                  >
                    {k}
                  </button>
                ))}
                <span />
                <button
                  onClick={bel}
                  aria-label="Bellen"
                  className="mx-auto mt-2 flex h-[68px] w-[68px] items-center justify-center rounded-full bg-[#1fb75a] transition active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <svg viewBox="0 0 24 24" className="h-8 w-8 fill-white"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z"/></svg>
                </button>
                <button
                  onClick={() => setNummer((n) => n.slice(0, -1))}
                  aria-label="Wissen"
                  className="mx-auto mt-2 flex h-[68px] w-[68px] items-center justify-center text-white/60 active:text-white"
                >
                  ⌫
                </button>
              </div>
            </div>
          )}

          {fase === "overgaan" && (
            <div className="flex flex-1 flex-col items-center justify-center gap-4">
              <div className="relative flex h-28 w-28 items-center justify-center">
                <span className="absolute inset-0 rounded-full bg-[#1fb75a]/30 pulsring" />
                <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-white/10 text-3xl font-semibold">112</span>
              </div>
              <div className="text-2xl font-semibold">Alarmnummer</div>
              <div className="text-white/60">Kiest…</div>
            </div>
          )}

          {fase === "gesprek" && (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex items-center gap-3 border-b border-white/10 px-5 pb-3 pt-2">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-600 text-sm font-bold">112</div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-semibold">{centralistNaam}</div>
                  <div className="flex items-center gap-2 text-[13px] tabular-nums text-white/60">
                    {fmt(sec)}
                    {luidspreker && <span className="rounded bg-sky-500/25 px-1.5 text-[11px] text-sky-200">luidspreker</span>}
                  </div>
                </div>
                <Golf actief={praat} />
              </div>

              {reanimeren && (
                <div className="flex items-center gap-3 bg-red-600/15 px-5 py-2 text-[12px] text-red-100">
                  <span className="hartslag inline-block h-3 w-3 rounded-full bg-red-500" />
                  <span>Je reanimeert: 30 compressies, 2 beademingen, 100–120 per minuut</span>
                </div>
              )}

              <div ref={scrollRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-3">
                {log.map((m, i) => (
                  <div key={i} className={`flex ${m.van === "u" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[85%] rounded-2xl px-3 py-2 text-[13.5px] leading-snug ${
                        m.van === "u" ? "rounded-br-md bg-[#1fb75a]/90 text-white" : "rounded-bl-md bg-white text-[#0f1b33]"
                      }`}
                    >
                      {m.tekst}
                    </div>
                  </div>
                ))}
                {praat && (
                  <div className="flex justify-start">
                    <div className="flex items-center gap-2 rounded-2xl rounded-bl-md bg-white/15 px-3 py-2 text-[12px] text-white/70">
                      <Golf actief /> centralist spreekt
                    </div>
                  </div>
                )}
              </div>

              <div className="border-t border-white/10 bg-[#0b1427] px-3 pb-4 pt-3">
                {wachtOpKeuze && stap < STAPPEN.length ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-white/50">Wat zeg je?</span>
                        {SpraakHerkenning ? (
                        <button
                          onClick={() => { setSpraak((v) => !v); setToonOpties(false); }}
                          className="text-[11px] font-semibold text-sky-300 hover:text-sky-200"
                        >
                          {spraak ? "Liever klikken" : "Liever spreken"}
                        </button>
                      ) : (
                        <span className="text-[11px] text-white/40">Spreken kan in Chrome, Edge of Safari</span>
                      )}
                    </div>
                    {spraakMelding && <div className="px-1 text-[12px] text-amber-200">{spraakMelding}</div>}
                    {spraak && micStatus !== "toegestaan" && micStatus !== "onbekend" && (
                      <MicrofoonStatus compact status={micStatus} detail={micDetail} onVraag={vraagMicrofoon} />
                    )}
                    {spraak && (
                      <div className="flex flex-col items-center gap-2 py-1">
                        <button
                          onClick={() => {
                            if (luistert) return stopLuisteren();
                            if (micStatus === "toegestaan") return luister(true);
                            vraagMicrofoon().then((ok) => ok && luister(true));
                          }}
                          aria-label={luistert ? "Stop met luisteren" : "Spreek je antwoord in"}
                          className={`relative flex h-16 w-16 items-center justify-center rounded-full transition active:scale-95 ${luistert ? "bg-red-600" : "bg-white/15 hover:bg-white/25"}`}
                        >
                          {luistert && <span className="absolute inset-0 rounded-full bg-red-600/40 pulsring" />}
                          <svg viewBox="0 0 24 24" className="relative h-7 w-7 fill-white"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-2.1A7 7 0 0 0 19 12h-2z"/></svg>
                        </button>
                        <div className="min-h-[2.5em] px-2 text-center text-[13px] leading-snug text-white/80">
                          {luistert ? (tussentekst ? `“${tussentekst}”` : "Ik luister… zeg het hardop.") : spraakMelding ? "" : "Tik op de microfoon en spreek je antwoord in."}
                        </div>
                        {!toonOpties && (
                          <button onClick={() => setToonOpties(true)} className="text-[12px] text-white/50 underline hover:text-white/80">
                            Toon antwoordopties
                          </button>
                        )}
                      </div>
                    )}
                    {(!spraak || toonOpties) && STAPPEN[stap].opties.map((o, i) => (
                      <button
                        key={i}
                        disabled={uitgeprobeerd.includes(i)}
                        onClick={() => kies(o, i)}
                        className="block w-full rounded-xl bg-white/10 px-3 py-2 text-left text-[13px] leading-snug transition hover:bg-white/20 disabled:opacity-30 disabled:line-through focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
                      >
                        {o.tekst}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 py-1">
                    {magOphangen && <div className="text-[12px] text-[#5fe08f]">De centralist geeft toestemming om op te hangen</div>}
                    <button
                      onClick={() => beeindig(!magOphangen)}
                      aria-label="Ophangen"
                      className={`flex h-14 w-14 items-center justify-center rounded-full bg-red-600 transition active:scale-95 ${magOphangen ? "pulsring-rood" : ""}`}
                    >
                      <svg viewBox="0 0 24 24" className="h-7 w-7 rotate-[135deg] fill-white"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z"/></svg>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {fase === "einde" && (
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-6 pt-4">
              <div className="text-center text-[13px] text-white/60">Gesprek beëindigd · {fmt(sec)}</div>
              {opgehangen && (
                <div className="mt-3 rounded-xl bg-red-600/20 p-3 text-[13px] leading-snug text-red-100">
                  Je hebt zelf opgehangen. Blijf altijd aan de lijn tot de centralist zegt dat je mag ophangen: de centralist helpt je bij het reanimeren en alarmeert extra hulp.
                </div>
              )}
              <div className="mt-4 flex items-end justify-between">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-white/50">Score</div>
                  <div className="text-5xl font-semibold tabular-nums">{score}<span className="text-2xl text-white/40">/5</span></div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-white/50">Ambulance met spoed</div>
                  <div className="text-2xl font-semibold tabular-nums">{alarmTijd !== null ? fmt(alarmTijd) : "niet gealarmeerd"}</div>
                </div>
              </div>
              <ul className="mt-5 space-y-2">
                {LEERPUNTEN.map((p, i) => (
                  <li key={i} className="flex gap-3 rounded-xl bg-white/5 p-3 text-[13px] leading-snug">
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${behaald[i] ? "bg-[#1fb75a]" : "bg-red-600"}`}>
                      {behaald[i] ? "✓" : "✕"}
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
              <button
                onClick={opnieuw}
                className="mt-6 w-full rounded-full bg-white py-3 text-[15px] font-semibold text-[#0f1b33] transition active:scale-[0.98]"
              >
                Opnieuw oefenen
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
