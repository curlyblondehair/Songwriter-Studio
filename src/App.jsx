import { useState, useEffect, useRef } from "react";
import {
  Plus,
  Trash2,
  Mic,
  Square,
  Guitar,
  Search,
  Shuffle,
  ListMusic,
  Download,
  Volume2,
  FileText,
  Headphones,
  Globe,
  LayoutDashboard,
  ArrowRight,
  ExternalLink,
  Play,
  Pause,
  ArrowDownCircle,
  Sparkles,
  BookmarkPlus,
  CornerDownLeft,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Layers,
  Copy,
  Check,
  SlidersHorizontal,
  X,
  Disc3,
  Save,
} from "lucide-react";
import AiLyricBot from "./AiLyricBot";
import { loadTakesForSong, saveTakeToDb, deleteTakeFromDb } from "./audioDb";
import { downloadTakeAsMp3 } from "./mp3Export";

const KEY_CHORDS = {
  "C Major": [
    { chord: "C", degree: "I" },
    { chord: "Dm", degree: "ii" },
    { chord: "Em", degree: "iii" },
    { chord: "F", degree: "IV" },
    { chord: "G", degree: "V" },
    { chord: "Am", degree: "vi" },
  ],
  "G Major": [
    { chord: "G", degree: "I" },
    { chord: "Am", degree: "ii" },
    { chord: "Bm", degree: "iii" },
    { chord: "C", degree: "IV" },
    { chord: "D", degree: "V" },
    { chord: "Em", degree: "vi" },
  ],
  "D Major": [
    { chord: "D", degree: "I" },
    { chord: "Em", degree: "ii" },
    { chord: "F#m", degree: "iii" },
    { chord: "G", degree: "IV" },
    { chord: "A", degree: "V" },
    { chord: "Bm", degree: "vi" },
  ],
  "A Minor": [
    { chord: "Am", degree: "i" },
    { chord: "Bdim", degree: "ii°" },
    { chord: "C", degree: "III" },
    { chord: "Dm", degree: "iv" },
    { chord: "Em", degree: "v" },
    { chord: "F", degree: "VI" },
    { chord: "G", degree: "VII" },
  ],
  "E Minor": [
    { chord: "Em", degree: "i" },
    { chord: "F#dim", degree: "ii°" },
    { chord: "G", degree: "III" },
    { chord: "Am", degree: "iv" },
    { chord: "Bm", degree: "v" },
    { chord: "C", degree: "VI" },
    { chord: "D", degree: "VII" },
  ],
};

const GENRE_PROGRESSIONS = {
  "OPM Hugot / Ballad": [
    {
      name: "Classic OPM (I - V - vi - iii - IV - I - ii - V)",
      indices: [0, 4, 5, 2, 3, 0, 1, 4],
      strum: "D - D U - U D U (slow, dynamic & expressive)",
    },
    {
      name: "Kundiman Pop (IV - V - iii - vi)",
      indices: [3, 4, 2, 5],
      strum: "Bass - pluck - pluck - pluck (4/4 warm ballad)",
    },
    {
      name: "Harana Lift (I - iii - IV - V)",
      indices: [0, 2, 3, 4],
      strum: "D - - U - U D U (gentle build into chorus)",
    },
  ],
  "Pop / Anthem": [
    {
      name: "Axis (I - V - vi - IV)",
      indices: [0, 4, 5, 3],
      strum: "D - D U - D U (steady driving pulse)",
    },
    {
      name: "Lift (vi - IV - I - V)",
      indices: [5, 3, 0, 4],
      strum: "D - D - D U D U (anthemic lift)",
    },
    {
      name: "Bright Drive (I - IV - vi - V)",
      indices: [0, 3, 5, 4],
      strum: "D D U U D U (forward momentum)",
    },
  ],
  "Indie / Folk": [
    {
      name: "Campfire (I - V - vi - IV)",
      indices: [0, 4, 5, 3],
      strum: "D - D U - U D U (relaxed acoustic swing)",
    },
    {
      name: "Storyteller (vi - V - IV - V)",
      indices: [5, 4, 3, 4],
      strum: "Fingerpick P-i-m-a or soft downstrums",
    },
    {
      name: "Open Road (I - iii - IV - V)",
      indices: [0, 2, 3, 4],
      strum: "D - U D U - D U (steady travel groove)",
    },
  ],
  "R&B / Groove": [
    {
      name: "Smooth Loop (ii - V - I - vi)",
      indices: [1, 4, 0, 5],
      strum: "Syncopated muted chucks + soft chord hits",
    },
    {
      name: "Late Night (vi - ii - V - I)",
      indices: [5, 1, 4, 0],
      strum: "Slow pocket groove with space on beat 2",
    },
    {
      name: "Warm Sway (IV - iii - ii - I)",
      indices: [3, 2, 1, 0],
      strum: "Laid-back downstrokes with gentle palm mute",
    },
  ],
  "Moody / Minor": [
    {
      name: "Andalusian Feel (i - VII - VI - V)",
      indices: [0, 6, 5, 4],
      strum: "D - D - D U - U (dramatic descending pull)",
    },
    {
      name: "Shadows (i - VI - III - VII)",
      indices: [0, 5, 2, 6],
      strum: "D - - U - D U (brooding steady pulse)",
    },
    {
      name: "Tension (i - iv - VII - III)",
      indices: [0, 3, 6, 2],
      strum: "Tight palm-muted downs building tension",
    },
  ],
};

const CHROMATIC_SHARP = [
  "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B",
];

function transposeChordName(chordStr, semitones) {
  const shift = ((Number(semitones) % 12) + 12) % 12;
  if (shift === 0) return chordStr;

  const match = chordStr.match(/^([A-G])([#b]?)(.*)$/);
  if (!match) return chordStr;

  const flatToSharp = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#" };
  const noteName = `${match[1]}${match[2]}`;
  const normalized = flatToSharp[noteName] || noteName;
  const idx = CHROMATIC_SHARP.indexOf(normalized);
  if (idx === -1) return chordStr;

  const nextNote = CHROMATIC_SHARP[(idx + shift) % 12];
  return `${nextNote}${match[3]}`;
}

function transposeLyricsBrackets(text, semitones) {
  return text.replace(/\[([^\]]+)\]/g, (full, inner) => {
    const trimmed = inner.trim();
    const parts = trimmed.split("/");
    const transposed = parts
      .map((part) => transposeChordName(part.trim(), semitones))
      .join("/");
    return `[${transposed}]`;
  });
}

function splitLineChordsAndLyrics(line) {
  const tokens = line.split(/(\[[^\]]+\])/g).filter(Boolean);
  let chordLine = "";
  let lyricLine = "";

  tokens.forEach((tok) => {
    if (/^\[[^\]]+\]$/.test(tok)) {
      const chordText = tok.slice(1, -1).trim();
      const targetPos = Math.max(chordLine.length, lyricLine.length);
      chordLine = chordLine.padEnd(targetPos, " ") + chordText + " ";
    } else {
      lyricLine += tok;
    }
  });

  return {
    chordLine: chordLine.trimEnd(),
    lyricLine,
  };
}

function stripChordBrackets(line) {
  return line.replace(/\[[^\]]+\]\s*/g, "").trim();
}

function createReverbImpulse(ctx, duration = 1.6, decay = 2.4) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch += 1) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i += 1) {
      const env = Math.pow(1 - i / length, decay);
      data[i] = (Math.random() * 2 - 1) * env;
    }
  }
  return impulse;
}

const TAGALOG_WORDS = [
  "mahal", "dasal", "tagal", "bawal", "dangal", "asal", "bagal", "kapal", "sampal",
  "sinta", "kita", "ligaya", "pag-asa", "alaala", "luha", "tala", "umaga", "pahinga",
  "ganda", "kasama", "mag-isa", "kanta", "musika", "salita", "mata", "dama", "saya",
  "puso", "mundo", "totoo", "sayo", "ako", "tayo", "buhay", "kulay", "gabay", "sabay",
  "tunay", "kamay", "ilaw", "araw", "ikaw", "galaw", "sigaw", "sayaw", "bitaw",
  "pangarap", "hanap", "ulap", "yakap", "hirap", "sarap", "kisap", "ganap", "sulyap",
  "langit", "sakit", "pait", "kapit", "lapit", "awit", "bakit", "ulit", "palit", "gamit",
  "gabi", "sabi", "tabi", "ngiti", "sandali", "muli", "hati", "pighati", "lungkot", "takot",
  "limot", "ikot", "sagot", "abot", "kumot", "hugot", "hangin", "bituin", "damdamin",
  "panalangin", "dilim", "lalim", "lihim", "amin", "atin", "tingin", "lambing", "hiling",
  "gising", "sining", "ningning", "piling", "tahanan", "daan", "buwan", "ulan", "nakaraan",
  "kailan", "paalam", "alam", "ramdam", "walang-hanggan", "kalayaan", "kapayapaan",
  "simula", "tiwala", "kawawa", "diwa", "ginhawa", "habang", "sayang", "kulang", "lamang",
  "hakbang", "linaw", "panahon", "ngayon", "kahapon", "alon", "dahon", "bangon", "hamon",
];

const TAGALOG_SYNONYM_GROUPS = [
  ["mahal", "sinta", "irog", "giliw", "pag-ibig", "pagsinta", "mutya"],
  ["sakit", "hapdi", "kirot", "pighati", "lungkot", "lumbay", "hinagpis"],
  ["saya", "ligaya", "tuwa", "galak", "ginhawa", "ngiti"],
  ["gabi", "dilim", "takipsilim", "hatinggabi", "karimlan"],
  ["araw", "liwanag", "sinag", "umaga", "bukang-liwayway", "tanglaw"],
  ["bituin", "tala", "buwan", "langit", "kalawakan", "ulap"],
  ["hangin", "simoy", "bagyo", "ambon", "ulan", "alon"],
  ["alaala", "gunita", "nakaraan", "kahapon", "bakas"],
  ["pangako", "sumpa", "tiwala", "pag-asa", "pangarap", "hiling"],
  ["paalam", "bitaw", "lisan", "layo", "pagitan", "hangganan"],
  ["yakap", "haplos", "kapit", "piling", "tabi", "kanlungan"],
  ["awit", "kanta", "himig", "musika", "harana", "tinig"],
];

const MOOD_WORD_PACKS = {
  tl: {
    "Hugot / Sakit": ["pighati", "luha", "bitaw", "paalam", "hapdi", "alaala", "lumbay", "sakit"],
    "Kilig / Pag-ibig": ["sinta", "tala", "yakap", "ngiti", "lambing", "tahanan", "pangako", "ligaya"],
    "Gabi / Ulan": ["buwan", "ambon", "hangin", "dilim", "kumot", "bituin", "ulap", "sandali"],
    "Pag-asa": ["umaga", "liwanag", "bangon", "pangarap", "gabay", "lakbay", "bukas", "simula"],
  },
  en: {
    "Heartache": ["echo", "fading", "hollow", "distance", "heavy", "goodbye", "linger", "scar"],
    "Warmth / Love": ["golden", "gravity", "shelter", "heartbeat", "closer", "forever", "home", "glow"],
    "Late Night": ["midnight", "neon", "static", "window", "raindrops", "shadows", "streetlights", "quiet"],
    "Hope": ["sunrise", "horizon", "breathe", "chase", "wings", "open", "spark", "begin"],
  },
};

const LYRIC_PROMPTS = {
  tl: [
    "Isang mensaheng tinype mo ng alas-dos ng madaling araw pero hindi mo na-send.",
    "Bumuhos ang ulan habang nakasakay ka sa jeep pauwi, at bigla mo siyang naalala.",
    "Nakatayo ka sa ilalim ng mga tala, nagtatanong kung pareho pa ba kayo ng tinitingnan.",
    "Yung katahimikan pagkatapos ng huling 'ingat ka palagi'.",
    "Isang kantang isinulat para sa sarili mo noong muntik ka nang sumuko.",
  ],
  en: [
    "A text message you typed at 2:00 AM and deleted before hitting send.",
    "Watching streetlights blur through a rainy car window on the drive home.",
    "Two people standing in the same crowded room feeling miles apart.",
    "The quiet morning after finally letting go of someone you loved.",
    "A reminder to your younger self that you made it through the storm.",
  ],
};

const DEFAULT_SPOTIFY_ARTISTS = [
  {
    id: "cup-of-joe",
    name: "Cup of Joe",
    spotifyUrl: "https://open.spotify.com/search/Cup%20of%20Joe",
    imageUrl: "/CupofJoe.jpg",
  },
  {
    id: "john-roberts",
    name: "John Roberts",
    spotifyUrl: "https://open.spotify.com/search/John%20Roberts",
    imageUrl: "/JanRoberts.jpg",
  },
];

function countTagalogSyllables(line) {
  const clean = line.replace(/\[.*?\]/g, "").trim().toLowerCase();
  if (!clean) return 0;
  const words = clean.split(/\s+/);
  return words.reduce((total, word) => {
    const w = word.replace(/[^a-zñ]/g, "");
    if (!w) return total;
    const normalized = w
      .replace(/([aeiou])([yw])(?![aeiou])/g, "$1")
      .replace(/[^aeiou]/g, " ");
    const vowels = normalized.trim().split(/\s+/).filter(Boolean);
    return total + (vowels.length || 1);
  }, 0);
}

function countEnglishSyllables(line) {
  const clean = line.replace(/\[.*?\]/g, "").trim().toLowerCase();
  if (!clean) return 0;
  const words = clean.split(/\s+/);
  return words.reduce((total, word) => {
    const w = word.replace(/[^a-z]/g, "");
    if (!w) return total;
    if (w.length <= 3) return total + 1;
    const trimmed = w
      .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "")
      .replace(/^y/, "");
    const matches = trimmed.match(/[aeiouy]{1,2}/g);
    return total + (matches ? matches.length : 1);
  }, 0);
}

function getTagalogRhymeKey(word) {
  const w = word.toLowerCase().replace(/[^a-zñ]/g, "");
  if (!w) return "";
  const mapVowel = (v) => (v === "e" ? "i" : v === "o" ? "u" : v);
  const match = w.match(/([aeiou])([^aeiou]*)$/);
  if (!match) return w.slice(-2);
  const vowel = mapVowel(match[1]);
  const coda = match[2];
  return `${vowel}${coda}`;
}

function findTagalogSynonyms(query) {
  const q = query.toLowerCase().replace(/[^a-zñ-]/g, "");
  if (!q) return [];
  const matches = new Set();

  TAGALOG_SYNONYM_GROUPS.forEach((group) => {
    if (group.some((item) => item === q || item.includes(q) || q.includes(item))) {
      group.forEach((word) => {
        if (word !== q) matches.add(word);
      });
    }
  });

  return Array.from(matches).map((word) => ({
    word,
    numSyllables: countTagalogSyllables(word),
  }));
}

function findTagalogRhymes(query, mode, customWords) {
  const q = query.toLowerCase().replace(/[^a-zñ]/g, "");
  if (!q) return [];
  const pool = Array.from(new Set([...TAGALOG_WORDS, ...customWords])).filter(
    (w) => w !== q && w.length > 1
  );

  const targetExact = q.slice(-2);
  const targetKey = getTagalogRhymeKey(q);
  const targetVowel = targetKey[0];

  const scored = pool
    .map((word) => {
      const key = getTagalogRhymeKey(word);
      let score = 0;
      if (word.endsWith(targetExact)) score = 3;
      else if (key === targetKey) score = 2;
      else if (mode === "near" && key[0] === targetVowel) score = 1;
      return {
        word,
        score,
        numSyllables: countTagalogSyllables(word),
      };
    })
    .filter((item) => (mode === "perfect" ? item.score >= 2 : item.score >= 1))
    .sort((a, b) => b.score - a.score || a.word.localeCompare(b.word));

  return scored.slice(0, 40);
}

function getLastWord(text) {
  const cleaned = text.replace(/\[.*?\]/g, "").replace(/[^a-zA-ZñÑ'\s-]/g, " ");
  const words = cleaned.trim().split(/\s+/).filter(Boolean);
  return words[words.length - 1] || "";
}

function analyzeLineFlow(sectionLyrics, countSyllablesFn) {
  const nonEmptyLines = sectionLyrics
    .split("\n")
    .map((l) => l.replace(/\[.*?\]/g, "").trim())
    .filter(Boolean);

  if (nonEmptyLines.length < 2) {
    return {
      hasComparison: false,
      prevWord: "",
      currWord: "",
      prevSyl: 0,
      currSyl: 0,
      sameSyl: false,
      sameEnding: false,
    };
  }

  const prevLine = nonEmptyLines[nonEmptyLines.length - 2];
  const currLine = nonEmptyLines[nonEmptyLines.length - 1];
  const prevWord = getLastWord(prevLine).toLowerCase();
  const currWord = getLastWord(currLine).toLowerCase();
  const prevSyl = countSyllablesFn(prevLine);
  const currSyl = countSyllablesFn(currLine);

  const prevKey = getTagalogRhymeKey(prevWord);
  const currKey = getTagalogRhymeKey(currWord);
  const sameEnding =
    Boolean(prevWord && currWord) &&
    (prevWord.slice(-2) === currWord.slice(-2) ||
      (prevKey && prevKey === currKey));

  return {
    hasComparison: true,
    prevWord,
    currWord,
    prevSyl,
    currSyl,
    sameSyl: prevSyl > 0 && prevSyl === currSyl,
    sameEnding,
  };
}

function buildSpotifyHref(artist) {
  const raw = (artist.spotifyUrl || "").trim();
  if (raw.startsWith("spotify:") || raw.startsWith("https://open.spotify.com/")) {
    return raw;
  }
  return `https://open.spotify.com/search/${encodeURIComponent(
    (artist.name || "OPM").trim()
  )}`;
}

const DEFAULT_SONG = {
  id: "song-1",
  title: "Tala sa Ulap",
  language: "tl",
  musicalKey: "C Major",
  bpm: 84,
  sections: [
    {
      id: "sec-1",
      type: "VERSE 1",
      lyrics:
        "[C] Sa ilalim ng malamig na [Am] buwan\n[F] Binibilang ang bawat [G] hakbang sa daan",
    },
    {
      id: "sec-2",
      type: "CHORUS",
      lyrics:
        "[F] Ikaw pa rin ang [G] awit sa gabi\n[C] Kahit malayo ka sa [Am] aking tabi",
    },
  ],
};

export default function App() {
  const [view, setView] = useState("dashboard");

  // One-at-a-time active feature per step (null = clean editor/prompter/mixer view)
  const [activeStep1Feature, setActiveStep1Feature] = useState("rhyme");
  const [activeStep2Feature, setActiveStep2Feature] = useState("progression");
  const [activeStep3Feature, setActiveStep3Feature] = useState("recorder");
  const [activeProduceFeature, setActiveProduceFeature] = useState("mixer");
  const [featuresMenuOpen, setFeaturesMenuOpen] = useState(true);

  const [songs, setSongs] = useState(() => {
    const saved = localStorage.getItem("songwriter_studio_songs");
    return saved ? JSON.parse(saved) : [DEFAULT_SONG];
  });
  const [activeSongId, setActiveSongId] = useState(songs[0]?.id || "song-1");
  const [focusedSectionId, setFocusedSectionId] = useState(null);

  const textareaRefs = useRef({});
  const cursorBySectionRef = useRef({});

  const [spotifyArtists, setSpotifyArtists] = useState(() => {
    const saved = localStorage.getItem("songwriter_spotify_artists_v2");
    return saved ? JSON.parse(saved) : DEFAULT_SPOTIFY_ARTISTS;
  });
  const [newArtistName, setNewArtistName] = useState("");
  const [newArtistLink, setNewArtistLink] = useState("");

  // Step 1 Tugma / Synonym / Prompt / Scrapbook state
  const [rhymeQuery, setRhymeQuery] = useState("gabi");
  const [rhymeMode, setRhymeMode] = useState("perfect");
  const [rhymes, setRhymes] = useState([]);
  const [rhymeLoading, setRhymeLoading] = useState(false);
  const [promptIdx, setPromptIdx] = useState(0);

  const [scrapLines, setScrapLines] = useState(() => {
    const saved = localStorage.getItem("songwriter_scrap_lines");
    return saved
      ? JSON.parse(saved)
      : ["Kahit malayo ka, ikaw pa rin ang pahinga"];
  });
  const [newScrapText, setNewScrapText] = useState("");

  // Step 2 Progression & Capo state
  const genreNames = Object.keys(GENRE_PROGRESSIONS);
  const [selectedGenre, setSelectedGenre] = useState(genreNames[0]);
  const [progressionIndex, setProgressionIndex] = useState(0);
  const [capoFret, setCapoFret] = useState(0);

  // Step 3 Auto-scroll, Stacked Chords, Overdub & IndexedDB Recording state
  const [autoScrollOn, setAutoScrollOn] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(2);
  const [stackChordsAbove, setStackChordsAbove] = useState(true);
  const prompterRef = useRef(null);

  const [recordRole, setRecordRole] = useState("instrument"); // "instrument" | "vocal"
  const [backingTakeId, setBackingTakeId] = useState(null);
  const [micNoiseClean, setMicNoiseClean] = useState(true);
  const backingAudioRef = useRef(null);

  const [takesBySong, setTakesBySong] = useState({});
  const [selectedTakeId, setSelectedTakeId] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // MP3 export loading state per take ID
  const [exportingTakeId, setExportingTakeId] = useState(null);

  // Produce your Music mixer & bounce state
  const [voiceVolume, setVoiceVolume] = useState(110); // % (0 - 150)
  const [instrumentVolume, setInstrumentVolume] = useState(100); // % (0 - 150)
  const [mixerTone, setMixerTone] = useState(0); // dB shelf (-10 to +10)
  const [mixerReverb, setMixerReverb] = useState(25); // % reverb wet (0 - 80)
  const [mixerEcho, setMixerEcho] = useState(15); // % echo wet (0 - 80)
  const [noiseCutFreq, setNoiseCutFreq] = useState(90); // Hz high-pass (20 - 250)
  const [selectedBackingId, setSelectedBackingId] = useState("");
  const [isBouncingMix, setIsBouncingMix] = useState(false);
  const [mixSavedNotice, setMixSavedNotice] = useState(false);

  const bounceRecorderRef = useRef(null);
  const produceVocalAudioRef = useRef(null);
  const produceBackingAudioRef = useRef(null);
  const mixerGraphRef = useRef(null);

  // Step 4 Compilation view & playback state
  const [step4Format, setStep4Format] = useState("stacked");
  const [copiedSheet, setCopiedSheet] = useState(false);
  const [isSongPlaying, setIsSongPlaying] = useState(false);
  const compilationAudioRef = useRef(null);

  // Metronome state
  const [isMetronomeOn, setIsMetronomeOn] = useState(false);
  const [beatPulse, setBeatPulse] = useState(false);
  const audioCtxRef = useRef(null);

  const activeSong = songs.find((s) => s.id === activeSongId) || songs[0];
  const songLang = activeSong.language || "tl";
  const currentTakes = takesBySong[activeSong.id] || [];
  const activeTake =
    currentTakes.find((t) => t.id === selectedTakeId) || currentTakes[0] || null;

  const instrumentTakes = currentTakes.filter(
    (t) => t.role === "instrument" || t.id !== activeTake?.id
  );

  const effectiveBackingTake =
    currentTakes.find((t) => t.id === selectedBackingId) ||
    (activeTake?.backingTakeId
      ? currentTakes.find((t) => t.id === activeTake.backingTakeId)
      : null) ||
    null;

  useEffect(() => {
    localStorage.setItem("songwriter_studio_songs", JSON.stringify(songs));
  }, [songs]);

  useEffect(() => {
    localStorage.setItem(
      "songwriter_spotify_artists_v2",
      JSON.stringify(spotifyArtists)
    );
  }, [spotifyArtists]);

  useEffect(() => {
    localStorage.setItem("songwriter_scrap_lines", JSON.stringify(scrapLines));
  }, [scrapLines]);

  useEffect(() => {
    let active = true;
    loadTakesForSong(activeSong.id)
      .then((records) => {
        if (!active) return;
        const formatted = records.map((rec) => ({
          id: rec.id,
          name: rec.name,
          role: rec.role || "instrument",
          backingTakeId: rec.backingTakeId || null,
          blob: rec.blob,
          url: rec.blob ? URL.createObjectURL(rec.blob) : "",
        }));
        setTakesBySong((prev) => ({
          ...prev,
          [activeSong.id]: formatted,
        }));
        setSelectedTakeId(formatted[0]?.id || null);

        const firstInst = formatted.find((t) => t.role === "instrument");
        setBackingTakeId(firstInst?.id || formatted[0]?.id || null);
      })
      .catch(() => {
        // Ignore IndexedDB error if unsupported
      });

    return () => {
      active = false;
    };
  }, [activeSong.id]);

  // Sync linked backing track when activeTake changes in Produce view
  useEffect(() => {
    if (activeTake?.backingTakeId) {
      setSelectedBackingId(activeTake.backingTakeId);
    } else if (activeTake?.role === "instrument") {
      setSelectedBackingId("");
    }
  }, [activeTake?.id, activeTake?.backingTakeId, activeTake?.role]);

  useEffect(() => {
    const currentSong = songs.find((s) => s.id === activeSongId) || songs[0];
    if (!isMetronomeOn || !currentSong) return;

    const bpm = Math.max(40, Math.min(240, Number(currentSong.bpm) || 90));
    const intervalMs = (60 / bpm) * 1000;
    let beatCount = 0;

    const playTick = () => {
      try {
        if (!audioCtxRef.current) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") ctx.resume();

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const isDownbeat = beatCount % 4 === 0;

        osc.type = "sine";
        osc.frequency.value = isDownbeat ? 1046.5 : 783.99;

        gain.gain.setValueAtTime(0.14, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.065);

        beatCount += 1;
        setBeatPulse(true);
        setTimeout(() => setBeatPulse(false), 90);
      } catch {
        // Ignore audio context block
      }
    };

    playTick();
    const timer = setInterval(playTick, intervalMs);
    return () => clearInterval(timer);
  }, [isMetronomeOn, activeSongId, songs]);

  useEffect(() => {
    if (view !== "step3" || !autoScrollOn) return;
    const timer = setInterval(() => {
      const el = prompterRef.current;
      if (!el) return;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
        setAutoScrollOn(false);
        return;
      }
      el.scrollTop += scrollSpeed * 0.6;
    }, 40);
    return () => clearInterval(timer);
  }, [view, autoScrollOn, scrollSpeed]);

  useEffect(() => {
    setAutoScrollOn(false);
    setIsSongPlaying(false);
    if (compilationAudioRef.current) {
      compilationAudioRef.current.pause();
    }
    if (produceVocalAudioRef.current) {
      produceVocalAudioRef.current.pause();
    }
    if (produceBackingAudioRef.current) {
      produceBackingAudioRef.current.pause();
    }
    if (backingAudioRef.current && !isRecording) {
      backingAudioRef.current.pause();
    }
  }, [view, activeSongId, isRecording]);

  // Build Web Audio graph for Produce your Music (Voice + Instrument + Noise Cut + EQ + Reverb + Echo)
  useEffect(() => {
    if (view !== "produce") return;
    const vocalEl = produceVocalAudioRef.current;
    if (!vocalEl) return;

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      let graph = mixerGraphRef.current;

      if (!graph) {
        const ctx = new AudioCtx();
        const highPass = ctx.createBiquadFilter();
        highPass.type = "highpass";
        highPass.frequency.value = 90;

        const lowShelf = ctx.createBiquadFilter();
        lowShelf.type = "lowshelf";
        lowShelf.frequency.value = 220;

        const highShelf = ctx.createBiquadFilter();
        highShelf.type = "highshelf";
        highShelf.frequency.value = 3200;

        const convolver = ctx.createConvolver();
        convolver.buffer = createReverbImpulse(ctx, 1.6, 2.4);

        const reverbGain = ctx.createGain();
        reverbGain.gain.value = 0.25;

        const delay = ctx.createDelay(1.0);
        delay.delayTime.value = 0.22;

        const feedback = ctx.createGain();
        feedback.gain.value = 0.3;

        const echoGain = ctx.createGain();
        echoGain.gain.value = 0.15;

        const masterGain = ctx.createGain();
        masterGain.gain.value = 1;

        const bounceDest = ctx.createMediaStreamDestination();

        // Shared bus: Noise Cut -> EQ -> Master + Reverb + Echo
        highPass.connect(lowShelf);
        lowShelf.connect(highShelf);
        highShelf.connect(masterGain);

        highShelf.connect(convolver);
        convolver.connect(reverbGain);
        reverbGain.connect(masterGain);

        highShelf.connect(delay);
        delay.connect(feedback);
        feedback.connect(delay);
        delay.connect(echoGain);
        echoGain.connect(masterGain);

        masterGain.connect(ctx.destination);
        masterGain.connect(bounceDest);

        graph = {
          ctx,
          highPass,
          lowShelf,
          highShelf,
          reverbGain,
          echoGain,
          masterGain,
          bounceStream: bounceDest.stream,
          vocalEl: null,
          vocalSource: null,
          vocalGain: null,
          backingEl: null,
          backingSource: null,
          backingGain: null,
        };
        mixerGraphRef.current = graph;
      }

      if (graph.vocalEl !== vocalEl) {
        if (graph.vocalSource) {
          try {
            graph.vocalSource.disconnect();
          } catch {
            // Ignore disconnect errors
          }
        }
        const vocalSource = graph.ctx.createMediaElementSource(vocalEl);
        const vocalGain = graph.ctx.createGain();
        vocalSource.connect(vocalGain);
        vocalGain.connect(graph.highPass);
        graph.vocalEl = vocalEl;
        graph.vocalSource = vocalSource;
        graph.vocalGain = vocalGain;
      }

      const backingEl = produceBackingAudioRef.current;
      if (backingEl && graph.backingEl !== backingEl) {
        if (graph.backingSource) {
          try {
            graph.backingSource.disconnect();
          } catch {
            // Ignore disconnect errors
          }
        }
        const backingSource = graph.ctx.createMediaElementSource(backingEl);
        const backingGain = graph.ctx.createGain();
        backingSource.connect(backingGain);
        backingGain.connect(graph.highPass);
        graph.backingEl = backingEl;
        graph.backingSource = backingSource;
        graph.backingGain = backingGain;
      }
    } catch {
      // Fallback if Web Audio is blocked
    }
  }, [view, activeTake?.id, effectiveBackingTake?.id]);

  // Apply mixer parameters in real time
  useEffect(() => {
    const graph = mixerGraphRef.current;
    if (!graph) return;

    const {
      ctx,
      highPass,
      lowShelf,
      highShelf,
      reverbGain,
      echoGain,
      vocalGain,
      backingGain,
    } = graph;
    const now = ctx.currentTime;

    if (vocalGain) {
      vocalGain.gain.setTargetAtTime(
        Math.max(0, Number(voiceVolume) / 100),
        now,
        0.02
      );
    }
    if (backingGain) {
      backingGain.gain.setTargetAtTime(
        Math.max(0, Number(instrumentVolume) / 100),
        now,
        0.02
      );
    }

    highPass.frequency.setTargetAtTime(
      Math.max(20, Number(noiseCutFreq)),
      now,
      0.02
    );
    lowShelf.gain.setTargetAtTime(Number(mixerTone) * 0.65, now, 0.02);
    highShelf.gain.setTargetAtTime(Number(mixerTone) * 0.45, now, 0.02);
    reverbGain.gain.setTargetAtTime(
      Math.max(0, Math.min(0.85, Number(mixerReverb) / 100)),
      now,
      0.02
    );
    echoGain.gain.setTargetAtTime(
      Math.max(0, Math.min(0.85, Number(mixerEcho) / 100)),
      now,
      0.02
    );
  }, [
    voiceVolume,
    instrumentVolume,
    mixerTone,
    mixerReverb,
    mixerEcho,
    noiseCutFreq,
  ]);

  useEffect(() => {
    const word = rhymeQuery.trim().toLowerCase();
    if (!word) {
      setRhymes([]);
      return;
    }

    if (songLang === "tl") {
      if (rhymeMode === "meaning") {
        setRhymes(findTagalogSynonyms(word));
        setRhymeLoading(false);
        return;
      }

      const userWords = songs
        .flatMap((s) => s.sections.map((sec) => sec.lyrics))
        .join(" ")
        .replace(/\[.*?\]/g, "")
        .toLowerCase()
        .split(/[^a-zñ]+/)
        .filter((w) => w.length > 1);

      setRhymes(findTagalogRhymes(word, rhymeMode, userWords));
      setRhymeLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setRhymeLoading(true);
      try {
        const queryParam =
          rhymeMode === "perfect"
            ? `rel_rhy=${encodeURIComponent(word)}`
            : rhymeMode === "near"
            ? `rel_nry=${encodeURIComponent(word)}`
            : `ml=${encodeURIComponent(word)}`;

        const res = await fetch(
          `https://api.datamuse.com/words?${queryParam}&md=s&max=40`,
          { signal: controller.signal }
        );
        const data = await res.json();
        setRhymes(data);
      } catch (err) {
        if (err.name !== "AbortError") setRhymes([]);
      } finally {
        setRhymeLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [rhymeQuery, rhymeMode, songLang, songs]);

  const recordCaretPosition = (secId, el) => {
    if (!el) return;
    const start =
      typeof el.selectionStart === "number"
        ? el.selectionStart
        : el.value.length;
    const end = typeof el.selectionEnd === "number" ? el.selectionEnd : start;
    cursorBySectionRef.current[secId] = { start, end };
  };

  const updateActiveSong = (updater) => {
    setSongs((prev) =>
      prev.map((song) => (song.id === activeSong.id ? updater(song) : song))
    );
  };

  const handleTransposeAll = (semitones) => {
    updateActiveSong((song) => ({
      ...song,
      sections: song.sections.map((sec) => ({
        ...sec,
        lyrics: transposeLyricsBrackets(sec.lyrics, semitones),
      })),
    }));
  };

  const createNewSong = () => {
    const newSong = {
      id: `song-${Date.now()}`,
      title: songLang === "tl" ? "Bagong Kanta" : "Untitled Track",
      language: songLang,
      musicalKey: "C Major",
      bpm: 90,
      sections: [{ id: `sec-${Date.now()}`, type: "VERSE 1", lyrics: "" }],
    };
    setSongs([newSong, ...songs]);
    setActiveSongId(newSong.id);
    if (view === "dashboard") setView("step1");
  };

  const buildFormattedSongText = () => {
    const lines = [
      `Title: ${activeSong.title || "Untitled Track"}`,
      `Language: ${(activeSong.language || "tl") === "tl" ? "Tagalog / OPM" : "English"}`,
      `Key: ${activeSong.musicalKey} | Tempo: ${activeSong.bpm} BPM`,
      "========================================",
      "",
    ];

    activeSong.sections.forEach((sec) => {
      lines.push(`[${sec.type}]`);
      sec.lyrics.split("\n").forEach((line) => {
        if (step4Format === "lyricsOnly") {
          const cleanLine = stripChordBrackets(line);
          lines.push(cleanLine);
          return;
        }
        const syl = countLineSyllables(line);
        const suffix =
          syl > 0 ? `  (${syl} ${songLang === "tl" ? "pantig" : "syl"})` : "";
        lines.push(`${line}${suffix}`);
      });
      lines.push("");
    });

    return lines.join("\n");
  };

  const exportSongSheet = () => {
    const content = buildFormattedSongText();
    const blob = new Blob([content], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeName = (activeSong.title || "song-sheet")
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-");
    link.href = url;
    link.download = `${safeName}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySongSheet = async () => {
    try {
      await navigator.clipboard.writeText(buildFormattedSongText());
      setCopiedSheet(true);
      setTimeout(() => setCopiedSheet(false), 1600);
    } catch {
      alert("Could not copy to clipboard.");
    }
  };

  const handleDownloadMp3 = async (take) => {
    if (!take || exportingTakeId) return;
    try {
      setExportingTakeId(take.id);
      let sourceBlob = take.blob;
      if (!sourceBlob && take.url) {
        const res = await fetch(take.url);
        sourceBlob = await res.blob();
      }
      if (!sourceBlob) {
        alert("Audio data is not available for export.");
        return;
      }
      const baseTitle = `${activeSong.title || "track"}-${take.name || "take"}`;
      await downloadTakeAsMp3(sourceBlob, baseTitle);
    } catch {
      alert("Could not export MP3 on this device.");
    } finally {
      setExportingTakeId(null);
    }
  };

  const deleteSong = (id, e) => {
    e.stopPropagation();
    if (songs.length === 1) return;
    const filtered = songs.filter((s) => s.id !== id);
    setSongs(filtered);
    if (activeSongId === id) setActiveSongId(filtered[0].id);
  };

  const addSection = (type) => {
    const newSec = { id: `sec-${Date.now()}`, type, lyrics: "" };
    updateActiveSong((song) => ({
      ...song,
      sections: [...song.sections, newSec],
    }));
    setFocusedSectionId(newSec.id);
  };

  const updateSectionLyrics = (secId, lyrics) => {
    updateActiveSong((song) => ({
      ...song,
      sections: song.sections.map((sec) =>
        sec.id === secId ? { ...sec, lyrics } : sec
      ),
    }));

    const lastWord = getLastWord(lyrics);
    if (lastWord) setRhymeQuery(lastWord);
  };

  const deleteSection = (secId) => {
    updateActiveSong((song) => ({
      ...song,
      sections: song.sections.filter((sec) => sec.id !== secId),
    }));
  };

  const appendToActiveSection = (snippet) => {
    const targetSec =
      activeSong.sections.find((s) => s.id === focusedSectionId) ||
      activeSong.sections[0];
    if (!targetSec) return;

    const secId = targetSec.id;
    const currentText = targetSec.lyrics || "";
    const el = textareaRefs.current[secId];
    const savedPos = cursorBySectionRef.current[secId];

    const isTextareaFocused = el && document.activeElement === el;
    const rawStart = isTextareaFocused
      ? el.selectionStart
      : savedPos?.start ?? currentText.length;
    const rawEnd = isTextareaFocused
      ? el.selectionEnd
      : savedPos?.end ?? rawStart;

    const start = Math.max(0, Math.min(Number(rawStart) || 0, currentText.length));
    const end = Math.max(start, Math.min(Number(rawEnd) || start, currentText.length));

    const before = currentText.slice(0, start);
    const after = currentText.slice(end);
    const needsLeadingSpace =
      before.length > 0 && !/\s$/.test(before) && !/^\s/.test(snippet);

    const insertion = `${needsLeadingSpace ? " " : ""}${snippet}`;
    const updatedLyrics = `${before}${insertion}${after}`;
    const nextCaretPos = before.length + insertion.length;

    cursorBySectionRef.current[secId] = {
      start: nextCaretPos,
      end: nextCaretPos,
    };

    setFocusedSectionId(secId);
    updateSectionLyrics(secId, updatedLyrics);

    requestAnimationFrame(() => {
      const targetEl = textareaRefs.current[secId];
      if (targetEl) {
        targetEl.focus();
        targetEl.setSelectionRange(nextCaretPos, nextCaretPos);
      }
    });
  };

  const insertChord = (chord) => {
    const shapeChord =
      capoFret > 0 ? transposeChordName(chord, -capoFret) : chord;
    appendToActiveSection(`[${shapeChord}] `);
  };

  const handleSaveScrap = (e) => {
    e.preventDefault();
    const clean = newScrapText.trim();
    if (!clean) return;
    setScrapLines((prev) => [clean, ...prev]);
    setNewScrapText("");
  };

  const removeScrap = (index) => {
    setScrapLines((prev) => prev.filter((_, idx) => idx !== index));
  };

  const currentChords =
    KEY_CHORDS[activeSong.musicalKey] || KEY_CHORDS["C Major"];

  const genreList =
    GENRE_PROGRESSIONS[selectedGenre] ||
    GENRE_PROGRESSIONS["OPM Hugot / Ballad"];
  const activeTemplate = genreList[progressionIndex % genreList.length];
  const generatedChords = activeTemplate.indices.map(
    (idx) => currentChords[idx % currentChords.length]?.chord
  );

  const handleGenreChange = (e) => {
    setSelectedGenre(e.target.value);
    setProgressionIndex(0);
  };

  const shuffleProgression = () => {
    setProgressionIndex((prev) => (prev + 1) % genreList.length);
  };

  const insertGeneratedProgression = () => {
    const formatted = generatedChords
      .map((c) => `[${capoFret > 0 ? transposeChordName(c, -capoFret) : c}]`)
      .join(" ");
    appendToActiveSection(`${formatted}\n`);
  };

  const stopBackingPlayback = () => {
    if (backingAudioRef.current) {
      backingAudioRef.current.pause();
      backingAudioRef.current.currentTime = 0;
    }
  };

  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      stopBackingPlayback();
      setIsRecording(false);
      return;
    }

    const selectedBacking =
      recordRole === "vocal"
        ? currentTakes.find((t) => t.id === backingTakeId) || currentTakes[0]
        : null;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          noiseSuppression: micNoiseClean,
          echoCancellation: micNoiseClean,
          autoGainControl: micNoiseClean,
        },
      });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stopBackingPlayback();
        const mimeType = recorder.mimeType || "audio/webm";
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        const takeId = `take-${Date.now()}`;
        const takeNumber = (takesBySong[activeSong.id]?.length || 0) + 1;
        const takeName =
          recordRole === "vocal"
            ? `Vocal Take #${takeNumber}${
                selectedBacking ? ` (over ${selectedBacking.name})` : ""
              }`
            : `Instrument Take #${takeNumber}`;
        const url = URL.createObjectURL(blob);

        try {
          await saveTakeToDb({
            id: takeId,
            songId: activeSong.id,
            name: takeName,
            role: recordRole,
            backingTakeId: selectedBacking?.id || null,
            blob,
            mimeType,
          });
        } catch {
          // Still keep in session state if IndexedDB is blocked
        }

        setTakesBySong((prev) => ({
          ...prev,
          [activeSong.id]: [
            {
              id: takeId,
              name: takeName,
              role: recordRole,
              backingTakeId: selectedBacking?.id || null,
              blob,
              url,
            },
            ...(prev[activeSong.id] || []),
          ],
        }));
        setSelectedTakeId(takeId);
        if (recordRole === "instrument") {
          setBackingTakeId(takeId);
        }

        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);

      if (recordRole === "vocal" && selectedBacking && backingAudioRef.current) {
        backingAudioRef.current.src = selectedBacking.url;
        backingAudioRef.current.currentTime = 0;
        backingAudioRef.current.play().catch(() => {});
      }
    } catch {
      alert("Microphone access denied or unavailable in your browser.");
    }
  };

  const handleDeleteTake = async (takeId) => {
    try {
      await deleteTakeFromDb(takeId);
    } catch {
      // Ignore error
    }
    setTakesBySong((prev) => {
      const updated = (prev[activeSong.id] || []).filter((t) => t.id !== takeId);
      if (selectedTakeId === takeId) {
        setSelectedTakeId(updated[0]?.id || null);
      }
      if (backingTakeId === takeId) {
        setBackingTakeId(updated[0]?.id || null);
      }
      return {
        ...prev,
        [activeSong.id]: updated,
      };
    });
  };

  const resetMixerSettings = () => {
    setVoiceVolume(110);
    setInstrumentVolume(100);
    setMixerTone(0);
    setMixerReverb(25);
    setMixerEcho(15);
    setNoiseCutFreq(90);
  };

  const handlePlayCombinedMix = async () => {
    const vocalEl = produceVocalAudioRef.current;
    const backingEl = produceBackingAudioRef.current;
    const graph = mixerGraphRef.current;
    if (!vocalEl) return;

    if (graph?.ctx?.state === "suspended") {
      await graph.ctx.resume().catch(() => {});
    }

    if (!vocalEl.paused) {
      vocalEl.pause();
      if (backingEl && !backingEl.paused) backingEl.pause();
      return;
    }

    vocalEl.currentTime = 0;
    if (backingEl && effectiveBackingTake) {
      backingEl.currentTime = 0;
      backingEl.play().catch(() => {});
    }
    vocalEl.play().catch(() => {});
  };

  const stopBounceEarly = () => {
    const vocalEl = produceVocalAudioRef.current;
    const backingEl = produceBackingAudioRef.current;
    if (vocalEl && !vocalEl.paused) vocalEl.pause();
    if (backingEl && !backingEl.paused) backingEl.pause();
    if (bounceRecorderRef.current && bounceRecorderRef.current.state !== "inactive") {
      bounceRecorderRef.current.stop();
    }
  };

  const handleSaveMixedTake = async () => {
    const vocalEl = produceVocalAudioRef.current;
    const backingEl = produceBackingAudioRef.current;
    const graph = mixerGraphRef.current;
    if (!vocalEl || !graph?.bounceStream || isBouncingMix) return;

    try {
      setIsBouncingMix(true);
      if (graph.ctx.state === "suspended") {
        await graph.ctx.resume();
      }

      const chunks = [];
      const recorder = new MediaRecorder(graph.bounceStream);
      bounceRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      const donePromise = new Promise((resolve) => {
        recorder.onstop = resolve;
      });

      vocalEl.currentTime = 0;
      if (backingEl && effectiveBackingTake) {
        backingEl.currentTime = 0;
      }

      recorder.start();
      if (backingEl && effectiveBackingTake) {
        await backingEl.play().catch(() => {});
      }
      await vocalEl.play();

      await new Promise((resolve) => {
        const onEnded = () => {
          vocalEl.removeEventListener("ended", onEnded);
          if (backingEl && !backingEl.paused) {
            backingEl.pause();
          }
          resolve();
        };
        vocalEl.addEventListener("ended", onEnded);
        recorder.addEventListener("stop", onEnded, { once: true });
      });

      if (recorder.state !== "inactive") {
        recorder.stop();
      }
      await donePromise;
      bounceRecorderRef.current = null;

      const mimeType = recorder.mimeType || "audio/webm";
      const blob = new Blob(chunks, { type: mimeType });
      if (blob.size === 0) return;

      const takeId = `take-mix-${Date.now()}`;
      const baseLabel = activeTake?.name || "Take";
      const takeName = `${baseLabel} (Mixed)`;
      const url = URL.createObjectURL(blob);

      try {
        await saveTakeToDb({
          id: takeId,
          songId: activeSong.id,
          name: takeName,
          role: "instrument",
          backingTakeId: null,
          blob,
          mimeType,
        });
      } catch {
        // Keep in current session even if DB write fails
      }

      setTakesBySong((prev) => ({
        ...prev,
        [activeSong.id]: [
          {
            id: takeId,
            name: takeName,
            role: "instrument",
            backingTakeId: null,
            blob,
            url,
          },
          ...(prev[activeSong.id] || []),
        ],
      }));
      setSelectedTakeId(takeId);
      setMixSavedNotice(true);
      setTimeout(() => setMixSavedNotice(false), 2200);
    } catch {
      alert("Could not save mixed take on this device.");
    } finally {
      bounceRecorderRef.current = null;
      setIsBouncingMix(false);
    }
  };

  const toggleCompilationPlayPause = () => {
    if (activeTake && compilationAudioRef.current) {
      if (isSongPlaying) {
        compilationAudioRef.current.pause();
        setIsSongPlaying(false);
      } else {
        compilationAudioRef.current.play();
        setIsSongPlaying(true);
      }
      return;
    }
    setIsMetronomeOn((prev) => {
      const next = !prev;
      setIsSongPlaying(next);
      return next;
    });
  };

  const handleAddArtist = (e) => {
    e.preventDefault();
    const trimmedName = newArtistName.trim();
    if (!trimmedName) return;

    const entry = {
      id: `artist-${Date.now()}`,
      name: trimmedName,
      spotifyUrl: newArtistLink.trim(),
      imageUrl: "",
    };
    setSpotifyArtists((prev) => [entry, ...prev.slice(0, 1)]);
    setNewArtistName("");
    setNewArtistLink("");
  };

  const countLineSyllables =
    songLang === "tl" ? countTagalogSyllables : countEnglishSyllables;

  const promptsList = LYRIC_PROMPTS[songLang] || LYRIC_PROMPTS.tl;
  const activePrompt = promptsList[promptIdx % promptsList.length];
  const moodPacks = MOOD_WORD_PACKS[songLang] || MOOD_WORD_PACKS.tl;
  const focusedSection =
    activeSong.sections.find((s) => s.id === focusedSectionId) ||
    activeSong.sections[0];

  const step1Features = [
    {
      id: "rhyme",
      label:
        songLang === "tl"
          ? "Tugma at Kasingkahulugan"
          : "Rhyme & Synonym Finder",
    },
    {
      id: "ai",
      label: songLang === "tl" ? "AI Lyric Helper" : "AI Lyric Assistant",
    },
    {
      id: "mood",
      label: songLang === "tl" ? "Salitang May Emosyon" : "Mood Word Bank",
    },
    {
      id: "scraps",
      label: songLang === "tl" ? "Baul ng Linya (Scraps)" : "Line Parking Lot",
    },
  ];

  const step2Features = [
    { id: "progression", label: "Progression Idea" },
    {
      id: "chords",
      label:
        capoFret > 0 ? `Capo ${capoFret} Chord Shapes` : "Chord Grid",
    },
  ];

  const step3Features = [
    { id: "recorder", label: "Record Instrument / Vocal Overdub" },
    { id: "reference", label: "Progression & Chord Reference" },
  ];

  const produceFeatures = [
    { id: "mixer", label: "Mixer (Voice, Guitar, Reverb & Noise Cut)" },
    { id: "reference", label: "Progression & Chord Reference" },
  ];

  const renderFeaturesSelector = (items, activeFeature, setActiveFeature) => (
    <div className="tool-box features-tab-wrap">
      <div className="features-tab-header">
        <h3>
          <SlidersHorizontal size={15} /> Features
        </h3>
        <div style={{ display: "flex", gap: "6px" }}>
          {activeFeature && (
            <button
              type="button"
              className="feature-hide-btn"
              onClick={() => setActiveFeature(null)}
              title="Close active feature"
            >
              <X size={13} /> Hide
            </button>
          )}
          <button
            type="button"
            className={`feature-tab-toggle-btn ${
              featuresMenuOpen ? "is-open" : ""
            }`}
            onClick={() => setFeaturesMenuOpen((o) => !o)}
          >
            {featuresMenuOpen ? "Close Tab" : "Open Tab"}
          </button>
        </div>
      </div>

      {featuresMenuOpen && (
        <div className="features-list">
          {items.map((item) => {
            const isSelected = activeFeature === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`feature-list-btn ${isSelected ? "active" : ""}`}
                onClick={() =>
                  setActiveFeature((prev) => (prev === item.id ? null : item.id))
                }
              >
                <span>{item.label}</span>
                <span>{isSelected ? "Close" : "Open"}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  const dashboardSteps = [
    {
      title: "Write the Words",
      desc: "Lyrics-only pad with pantig/syllable count, tugma, synonyms & idea vault",
      icon: <FileText size={21} />,
      tone: "orange",
      targetView: "step1",
    },
    {
      title: "Find the Feeling",
      desc: "Editable lyrics paired with capo helper, transpose, progressions & chords",
      icon: <Headphones size={21} />,
      tone: "red",
      targetView: "step2",
    },
    {
      title: "Strum & Sing",
      desc: "Record instrument first or overdub vocals while listening to backing take",
      icon: <Mic size={21} />,
      tone: "green",
      targetView: "step3",
    },
    {
      title: "Produce your Music",
      desc: "Adjust voice & instrument volume, reverb, echo, tone EQ & noise cut",
      icon: <Disc3 size={21} />,
      tone: "blue",
      targetView: "produce",
    },
    {
      title: "Keep & Share",
      desc: "Song compilation with display modes, copy sheet, MP3 export & take player",
      icon: <Globe size={21} />,
      tone: "blue",
      targetView: "step4",
    },
  ];

  const renderSongSidebar = () => (
    <aside className="sidebar">
      <button className="btn-primary" onClick={createNewSong}>
        <Plus size={16} /> New Song
      </button>
      <div className="song-list">
        {songs.map((song) => (
          <div
            key={song.id}
            className={`song-item ${song.id === activeSong.id ? "active" : ""}`}
            onClick={() => setActiveSongId(song.id)}
          >
            <div>
              <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                {song.title || "Untitled Track"}
              </div>
              <div className="song-item-meta">
                {(song.language || "tl").toUpperCase()} • {song.musicalKey} •{" "}
                {song.bpm} BPM
              </div>
            </div>
            {songs.length > 1 && (
              <button
                className="icon-btn"
                onClick={(e) => deleteSong(song.id, e)}
                title="Delete song"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        ))}
      </div>
    </aside>
  );

  const renderLyricEditor = (placeholderText) => (
    <>
      <div className="section-toolbar">
        {["VERSE", "PRE-CHORUS", "CHORUS", "BRIDGE", "OUTRO"].map((label) => (
          <button
            key={label}
            type="button"
            className="btn-secondary"
            onClick={() => addSection(label)}
          >
            <Plus size={14} /> {label}
          </button>
        ))}
      </div>

      {activeSong.sections.map((section) => {
        const lines = section.lyrics.split("\n");
        const cleanWords = section.lyrics
          .replace(/\[.*?\]/g, "")
          .trim()
          .split(/\s+/)
          .filter(Boolean).length;
        const totalSyl = lines.reduce(
          (sum, l) => sum + countLineSyllables(l),
          0
        );

        return (
          <div
            key={section.id}
            className={`section-card ${
              focusedSectionId === section.id ? "focused" : ""
            }`}
            onClick={() => setFocusedSectionId(section.id)}
          >
            <div className="section-header">
              <span className="section-badge">{section.type}</span>
              <span className="section-stats">
                {cleanWords} {cleanWords === 1 ? "word" : "words"} • {totalSyl}{" "}
                {songLang === "tl" ? "pantig" : "syllables"}
              </span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => deleteSection(section.id)}
                title="Remove section"
              >
                <Trash2 size={15} />
              </button>
            </div>

            <div className="lyric-editor-grid">
              <textarea
                ref={(node) => {
                  if (node) textareaRefs.current[section.id] = node;
                  else delete textareaRefs.current[section.id];
                }}
                className="lyric-textarea"
                value={section.lyrics}
                onFocus={(e) => {
                  setFocusedSectionId(section.id);
                  recordCaretPosition(section.id, e.currentTarget);
                }}
                onPointerDown={(e) => {
                  setFocusedSectionId(section.id);
                  const target = e.currentTarget;
                  requestAnimationFrame(() =>
                    recordCaretPosition(section.id, target)
                  );
                }}
                onClick={(e) => recordCaretPosition(section.id, e.currentTarget)}
                onSelect={(e) => recordCaretPosition(section.id, e.currentTarget)}
                onKeyUp={(e) => recordCaretPosition(section.id, e.currentTarget)}
                onInput={(e) => recordCaretPosition(section.id, e.currentTarget)}
                onChange={(e) => {
                  recordCaretPosition(section.id, e.currentTarget);
                  updateSectionLyrics(section.id, e.target.value);
                }}
                placeholder={placeholderText}
              />
              <div
                className="syllable-column"
                title={
                  songLang === "tl" ? "Bilang ng pantig" : "Syllables per line"
                }
              >
                {lines.map((line, idx) => (
                  <div key={idx}>{countLineSyllables(line) || "·"}</div>
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );

  return (
    <div>
      <header className="topbar">
        <div className="topbar-brand">
          <img
            src="/logo.png"
            alt="Songwriter Studio Logo"
            className="logo-badge"
          />
          <span>Songwriter Studio</span>
        </div>

        <nav className="topbar-nav">
          <button
            type="button"
            className={`nav-pill ${view === "dashboard" ? "active" : ""}`}
            onClick={() => setView("dashboard")}
          >
            <LayoutDashboard size={14} /> Dashboard
          </button>
        </nav>
      </header>

      {view === "dashboard" && (
        <div className="dashboard-shell">
          <section className="dash-panel">
            <div>
              <h1 className="dash-heading">Let&apos;s Write Your New Song!</h1>
              <div className="step-list">
                {dashboardSteps.map((step) => (
                  <div
                    key={step.title}
                    className="step-row"
                    onClick={() => setView(step.targetView)}
                  >
                    <div className={`step-icon ${step.tone}`}>{step.icon}</div>
                    <div>
                      <div className="step-title">{step.title}</div>
                      <div className="step-desc">{step.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="dash-footer-bar">
              <div className="song-item-meta">
                Current track: <strong>{activeSong.title}</strong> (
                {activeSong.musicalKey} • {activeSong.bpm} BPM)
              </div>
              <button
                type="button"
                className="btn-start-writing"
                onClick={() => setView("step1")}
              >
                Start Step 1 <ArrowRight size={16} />
              </button>
            </div>
          </section>

          <section className="dash-panel">
            <div>
              <h2 className="dash-heading">Wanna listen first?</h2>
              <div className="listen-cards">
                {spotifyArtists.map((artist) => (
                  <div key={artist.id} className="artist-card">
                    {artist.imageUrl ? (
                      <img
                        src={artist.imageUrl}
                        alt={artist.name}
                        className="artist-banner"
                      />
                    ) : (
                      <div className="artist-banner-fallback">
                        {artist.name.toUpperCase()}
                      </div>
                    )}
                    <div className="artist-card-footer">
                      <a
                        href={buildSpotifyHref(artist)}
                        target="_blank"
                        rel="noreferrer"
                        className="spotify-link"
                      >
                        <span className="spotify-dot">♪</span>
                        <span>{artist.name}</span>
                      </a>
                      <a
                        href={buildSpotifyHref(artist)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-secondary"
                      >
                        Spotify <ExternalLink size={13} />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <form className="artist-edit-row" onSubmit={handleAddArtist}>
              <input
                className="rhyme-input"
                value={newArtistName}
                onChange={(e) => setNewArtistName(e.target.value)}
                placeholder="Swap band name..."
              />
              <input
                className="rhyme-input"
                value={newArtistLink}
                onChange={(e) => setNewArtistLink(e.target.value)}
                placeholder="Spotify URL or uri (optional)"
              />
              <button type="submit" className="btn-primary">
                Save
              </button>
            </form>
          </section>
        </div>
      )}

      {/* STEP 1 */}
      {view === "step1" && (
        <div className="app-layout">
          {renderSongSidebar()}

          <main className="editor-area">
            <div className="song-header">
              <input
                className="title-input"
                value={activeSong.title}
                onChange={(e) =>
                  updateActiveSong((s) => ({ ...s, title: e.target.value }))
                }
                placeholder="Pamagat ng Kanta / Song Title..."
              />
              <div className="lang-toggle">
                <button
                  type="button"
                  className={`lang-btn ${songLang === "tl" ? "active" : ""}`}
                  onClick={() =>
                    updateActiveSong((s) => ({ ...s, language: "tl" }))
                  }
                >
                  Tagalog
                </button>
                <button
                  type="button"
                  className={`lang-btn ${songLang === "en" ? "active" : ""}`}
                  onClick={() =>
                    updateActiveSong((s) => ({ ...s, language: "en" }))
                  }
                >
                  English
                </button>
              </div>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setView("step2")}
              >
                Next: Chords <ArrowRight size={15} />
              </button>
            </div>

            <div className="spark-banner">
              <div className="spark-text">
                <span className="spark-label">
                  {songLang === "tl" ? "Inspirasyon / Prompt" : "Lyric Spark"}
                </span>
                &ldquo;{activePrompt}&rdquo;
              </div>
              <div className="spark-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setPromptIdx((i) => i + 1)}
                >
                  <Sparkles size={14} /> New Spark
                </button>
              </div>
            </div>

            {(() => {
              const flow = analyzeLineFlow(
                focusedSection?.lyrics || "",
                countLineSyllables
              );
              if (!flow.hasComparison) return null;

              return (
                <div className="flow-check-bar">
                  <div>
                    <strong>
                      {songLang === "tl" ? "Daloy ng Linya:" : "Line Flow:"}
                    </strong>{" "}
                    {songLang === "tl"
                      ? `Huling linya: ${flow.prevSyl} pantig vs. Kasalukuyan: ${flow.currSyl} pantig`
                      : `Prev line: ${flow.prevSyl} syl vs. Current: ${flow.currSyl} syl`}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "6px",
                      alignItems: "center",
                    }}
                  >
                    <span
                      className={`flow-badge ${flow.sameSyl ? "match" : ""}`}
                    >
                      {flow.sameSyl
                        ? songLang === "tl"
                          ? "Pantay ang Pantig"
                          : "Matching Meter"
                        : `${flow.currSyl - flow.prevSyl > 0 ? "+" : ""}${
                            flow.currSyl - flow.prevSyl
                          } ${songLang === "tl" ? "pantig" : "syl"}`}
                    </span>
                    <span
                      className={`flow-badge ${flow.sameEnding ? "match" : ""}`}
                    >
                      {flow.sameEnding
                        ? songLang === "tl"
                          ? "May Tugma / Tunog"
                          : "Rhyme / Sound Match"
                        : songLang === "tl"
                        ? "Ibang Hulihan"
                        : "Different Ending"}
                    </span>
                    {flow.prevWord && (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => {
                          setActiveStep1Feature("rhyme");
                          setFeaturesMenuOpen(true);
                          setRhymeMode("perfect");
                          setRhymeQuery(flow.prevWord);
                        }}
                      >
                        {songLang === "tl"
                          ? `Itugma sa "${flow.prevWord}"`
                          : `Rhyme "${flow.prevWord}"`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}

            {renderLyricEditor(
              songLang === "tl"
                ? "Step 1: Isulat muna ang liriko (walang chords). Pumili ng feature sa kanan para magbukas ng tool..."
                : "Step 1: Write lyrics only first. Pick a feature on the right to open one tool at a time..."
            )}
          </main>

          <aside className="tools-panel">
            {renderFeaturesSelector(
              step1Features,
              activeStep1Feature,
              setActiveStep1Feature
            )}

            {activeStep1Feature === "ai" && (
              <AiLyricBot
                language={songLang}
                sectionType={focusedSection?.type || "VERSE"}
                onInsertLines={(lines) => appendToActiveSection(lines)}
              />
            )}

            {activeStep1Feature === "rhyme" && (
              <div className="tool-box">
                <h3>
                  <Search size={15} />{" "}
                  {songLang === "tl"
                    ? "Tugma at Kasingkahulugan"
                    : "Rhyme & Synonym Finder"}
                </h3>
                <div className="rhyme-search-row">
                  <input
                    className="rhyme-input"
                    value={rhymeQuery}
                    onChange={(e) => setRhymeQuery(e.target.value)}
                    placeholder={
                      songLang === "tl"
                        ? "Mag-type ng salita (hal. mahal, gabi)..."
                        : "Type a word..."
                    }
                  />
                </div>
                <div className="rhyme-tabs">
                  <button
                    type="button"
                    className={`rhyme-tab ${
                      rhymeMode === "perfect" ? "active" : ""
                    }`}
                    onClick={() => setRhymeMode("perfect")}
                  >
                    {songLang === "tl" ? "Tugma" : "Perfect"}
                  </button>
                  <button
                    type="button"
                    className={`rhyme-tab ${
                      rhymeMode === "near" ? "active" : ""
                    }`}
                    onClick={() => setRhymeMode("near")}
                  >
                    {songLang === "tl" ? "Patinig" : "Near"}
                  </button>
                  <button
                    type="button"
                    className={`rhyme-tab ${
                      rhymeMode === "meaning" ? "active" : ""
                    }`}
                    onClick={() => setRhymeMode("meaning")}
                  >
                    {songLang === "tl" ? "Kasingkahulugan" : "Synonym"}
                  </button>
                </div>

                {rhymeLoading ? (
                  <div className="rhyme-status">Searching...</div>
                ) : rhymes.length === 0 ? (
                  <div className="rhyme-status">
                    No matches for &ldquo;{rhymeQuery}&rdquo;. Try another word
                    or tab.
                  </div>
                ) : (
                  <div className="rhyme-chips">
                    {rhymes.map((item) => (
                      <button
                        key={item.word}
                        type="button"
                        className="rhyme-chip"
                        onClick={() => appendToActiveSection(item.word)}
                        title="Click to insert into active section"
                      >
                        {item.word}
                        {item.numSyllables ? (
                          <span className="rhyme-syl">
                            {item.numSyllables}
                            {songLang === "tl" ? "p" : "s"}
                          </span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeStep1Feature === "mood" && (
              <div className="tool-box">
                <h3>
                  <Sparkles size={15} />{" "}
                  {songLang === "tl"
                    ? "Salitang May Emosyon"
                    : "Mood Word Bank"}
                </h3>
                {Object.entries(moodPacks).map(([mood, words]) => (
                  <div key={mood} style={{ marginBottom: "8px" }}>
                    <div
                      className="song-item-meta"
                      style={{ marginBottom: "4px", fontWeight: 600 }}
                    >
                      {mood}
                    </div>
                    <div className="mood-pills">
                      {words.map((w) => (
                        <button
                          key={w}
                          type="button"
                          className="mood-pill"
                          onClick={() => {
                            setRhymeQuery(w);
                            appendToActiveSection(w);
                          }}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeStep1Feature === "scraps" && (
              <div className="tool-box">
                <h3>
                  <BookmarkPlus size={15} />{" "}
                  {songLang === "tl"
                    ? "Baul ng Linya (Scraps)"
                    : "Line Parking Lot"}
                </h3>
                <form className="scrap-input-row" onSubmit={handleSaveScrap}>
                  <input
                    className="rhyme-input"
                    value={newScrapText}
                    onChange={(e) => setNewScrapText(e.target.value)}
                    placeholder={
                      songLang === "tl"
                        ? "Itabi muna ang magandang linya..."
                        : "Save a stray line or hook..."
                    }
                  />
                  <button type="submit" className="btn-primary">
                    Save
                  </button>
                </form>

                <div className="scrap-list">
                  {scrapLines.map((line, idx) => (
                    <div key={`${line}-${idx}`} className="scrap-item">
                      <span>{line}</span>
                      <div className="scrap-item-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ color: "#60a5fa" }}
                          onClick={() => appendToActiveSection(`${line}\n`)}
                          title="Insert into active section"
                        >
                          <CornerDownLeft size={14} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => removeScrap(idx)}
                          title="Delete scrap"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* STEP 2 */}
      {view === "step2" && (
        <div className="app-layout">
          {renderSongSidebar()}

          <main className="editor-area">
            <div className="song-header">
              <input
                className="title-input"
                value={activeSong.title}
                onChange={(e) =>
                  updateActiveSong((s) => ({ ...s, title: e.target.value }))
                }
              />
              <select
                className="meta-select"
                value={activeSong.musicalKey}
                onChange={(e) =>
                  updateActiveSong((s) => ({ ...s, musicalKey: e.target.value }))
                }
              >
                {Object.keys(KEY_CHORDS).map((k) => (
                  <option key={k} value={k}>
                    Key: {k}
                  </option>
                ))}
              </select>
              <input
                type="number"
                className="bpm-input"
                value={activeSong.bpm}
                onChange={(e) =>
                  updateActiveSong((s) => ({
                    ...s,
                    bpm: Number(e.target.value),
                  }))
                }
                title="BPM"
              />
              <button
                type="button"
                className="btn-primary"
                onClick={() => setView("step3")}
              >
                Next: Record <ArrowRight size={15} />
              </button>
            </div>

            <div className="transpose-bar">
              <span className="transpose-label">Capo:</span>
              <select
                className="meta-select"
                value={capoFret}
                onChange={(e) => setCapoFret(Number(e.target.value))}
              >
                {[0, 1, 2, 3, 4, 5, 6, 7].map((fret) => (
                  <option key={fret} value={fret}>
                    {fret === 0 ? "No Capo (Fret 0)" : `Capo Fret ${fret}`}
                  </option>
                ))}
              </select>

              <span className="transpose-label" style={{ marginLeft: "8px" }}>
                Transpose Lyrics:
              </span>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => handleTransposeAll(-1)}
                title="Shift all [Chords] down 1 semitone"
              >
                <ArrowDown size={14} /> -1 Semitone
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => handleTransposeAll(1)}
                title="Shift all [Chords] up 1 semitone"
              >
                <ArrowUp size={14} /> +1 Semitone
              </button>
            </div>

            {renderLyricEditor(
              "Edit your lyrics and select a feature on the right to insert [Chords]..."
            )}
          </main>

          <aside className="tools-panel">
            {renderFeaturesSelector(
              step2Features,
              activeStep2Feature,
              setActiveStep2Feature
            )}

            {activeStep2Feature === "progression" && (
              <div className="tool-box">
                <h3>
                  <ListMusic size={15} /> Progression Idea (
                  {activeSong.musicalKey})
                </h3>
                <div className="prog-controls">
                  <select
                    className="prog-select"
                    value={selectedGenre}
                    onChange={handleGenreChange}
                  >
                    {genreNames.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn-shuffle-prog"
                    onClick={shuffleProgression}
                  >
                    <Shuffle size={14} /> Next
                  </button>
                </div>
                <div className="song-item-meta" style={{ marginBottom: "8px" }}>
                  {activeTemplate.name}
                </div>
                <div className="strum-box">
                  <strong>Strum / Feel:</strong> {activeTemplate.strum}
                </div>
                <div className="prog-preview">
                  {generatedChords.map((chord, idx) => {
                    const displayChord =
                      capoFret > 0
                        ? transposeChordName(chord, -capoFret)
                        : chord;
                    return (
                      <button
                        key={`${chord}-${idx}`}
                        type="button"
                        className="prog-chord-pill"
                        style={{ cursor: "pointer", border: "none" }}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => insertChord(chord)}
                        title={
                          capoFret > 0
                            ? `Insert [${displayChord}] at cursor (sounds ${chord})`
                            : `Insert [${displayChord}] at cursor`
                        }
                      >
                        {displayChord}
                      </button>
                    );
                  })}
                </div>
                <div className="prog-actions">
                  <button
                    type="button"
                    className="btn-insert-prog"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={insertGeneratedProgression}
                  >
                    Insert Progression
                  </button>
                </div>
              </div>
            )}

            {activeStep2Feature === "chords" && (
              <div className="tool-box">
                <h3>
                  <Guitar size={16} />{" "}
                  {capoFret > 0
                    ? `Capo ${capoFret} Shapes (${activeSong.musicalKey})`
                    : `Chords in ${activeSong.musicalKey}`}
                </h3>
                <div className="chord-grid">
                  {currentChords.map(({ chord, degree }) => {
                    const shapeChord =
                      capoFret > 0
                        ? transposeChordName(chord, -capoFret)
                        : chord;
                    return (
                      <button
                        key={chord}
                        type="button"
                        className="chord-btn"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => insertChord(chord)}
                        title={
                          capoFret > 0
                            ? `Shape ${shapeChord} • Sounds ${chord}`
                            : `${chord} (${degree})`
                        }
                      >
                        {shapeChord}
                        <span className="chord-degree">
                          {capoFret > 0 ? `${degree}→${chord}` : degree}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* STEP 3 */}
      {view === "step3" && (
        <div className="app-layout">
          {renderSongSidebar()}

          <main className="editor-area">
            <div className="song-header">
              <h2 className="title-input">{activeSong.title}</h2>
              <span className="song-item-meta">
                Key: <strong>{activeSong.musicalKey}</strong> •{" "}
                <strong>{activeSong.bpm} BPM</strong>
              </span>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setStackChordsAbove((v) => !v)}
                title="Toggle chords stacked above lyrics vs inline"
              >
                <Layers size={14} />{" "}
                {stackChordsAbove ? "Stacked Chords" : "Inline Chords"}
              </button>
              <button
                type="button"
                className={`metronome-btn ${isMetronomeOn ? "active" : ""}`}
                onClick={() => setIsMetronomeOn((v) => !v)}
              >
                <Volume2 size={15} />
                <span>{isMetronomeOn ? "Stop Click" : "Metronome"}</span>
                <span
                  className={`beat-dot ${
                    isMetronomeOn && beatPulse ? "pulse" : ""
                  }`}
                />
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setView("produce")}
              >
                <Disc3 size={15} /> Produce Music
              </button>
            </div>

            <div className="scroll-controls-bar">
              <button
                type="button"
                className={`scroll-toggle-btn ${autoScrollOn ? "active" : ""}`}
                onClick={() => setAutoScrollOn((v) => !v)}
              >
                <ArrowDownCircle size={17} />
                <span>Auto-Scroll: {autoScrollOn ? "ON" : "OFF"}</span>
              </button>

              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setAutoScrollOn(false);
                  if (prompterRef.current) prompterRef.current.scrollTop = 0;
                }}
                title="Reset scroll to top"
              >
                <RotateCcw size={14} /> Top
              </button>

              <label className="speed-control">
                <span>
                  Scroll Speed: <strong>{scrollSpeed}x</strong>
                </span>
                <input
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={scrollSpeed}
                  onChange={(e) => setScrollSpeed(Number(e.target.value))}
                />
              </label>
            </div>

            <div className="prompter-box" ref={prompterRef}>
              {activeSong.sections.map((sec) => (
                <div key={sec.id} className="prompter-section">
                  <div
                    className="section-badge"
                    style={{ marginBottom: "8px", display: "inline-block" }}
                  >
                    {sec.type}
                  </div>
                  {sec.lyrics.split("\n").map((line, i) => {
                    if (!stackChordsAbove) {
                      return (
                        <div key={i} className="prompter-line">
                          {line || " "}
                        </div>
                      );
                    }
                    const { chordLine, lyricLine } = splitLineChordsAndLyrics(line);
                    return (
                      <div key={i}>
                        {chordLine ? (
                          <div className="chord-above-line">{chordLine}</div>
                        ) : null}
                        <div className="lyric-below-line">{lyricLine || " "}</div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </main>

          <aside className="tools-panel">
            {renderFeaturesSelector(
              step3Features,
              activeStep3Feature,
              setActiveStep3Feature
            )}

            {activeStep3Feature === "recorder" && (
              <div className="tool-box">
                <h3>
                  <Mic size={16} /> Record Instrument / Vocal Overdub
                </h3>

                <div className="rhyme-tabs" style={{ marginBottom: "10px" }}>
                  <button
                    type="button"
                    className={`rhyme-tab ${
                      recordRole === "instrument" ? "active" : ""
                    }`}
                    onClick={() => setRecordRole("instrument")}
                  >
                    1. Instrument
                  </button>
                  <button
                    type="button"
                    className={`rhyme-tab ${
                      recordRole === "vocal" ? "active" : ""
                    }`}
                    onClick={() => setRecordRole("vocal")}
                  >
                    2. Vocal Overdub
                  </button>
                </div>

                {recordRole === "vocal" && currentTakes.length > 0 && (
                  <div style={{ marginBottom: "10px" }}>
                    <div
                      className="song-item-meta"
                      style={{ marginBottom: "4px" }}
                    >
                      Play backing track while singing (use earphones):
                    </div>
                    <select
                      className="meta-select"
                      style={{ width: "100%" }}
                      value={backingTakeId || currentTakes[0]?.id || ""}
                      onChange={(e) => setBackingTakeId(e.target.value)}
                    >
                      {currentTakes.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <label
                  className="song-item-meta"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    marginBottom: "10px",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={micNoiseClean}
                    onChange={(e) => setMicNoiseClean(e.target.checked)}
                  />
                  <span>Mic Noise &amp; Echo Suppression (while recording)</span>
                </label>

                <audio ref={backingAudioRef} style={{ display: "none" }} />

                <button
                  type="button"
                  className={`record-btn ${isRecording ? "recording" : ""}`}
                  onClick={toggleRecording}
                >
                  {isRecording ? (
                    <>
                      <Square size={16} /> Stop Recording
                    </>
                  ) : recordRole === "vocal" ? (
                    <>
                      <Mic size={16} /> Start Vocal Overdub
                    </>
                  ) : (
                    <>
                      <Mic size={16} /> Start Instrument Take
                    </>
                  )}
                </button>

                {currentTakes.map((take) => (
                  <div key={take.id} className="take-item">
                    <div className="take-header">
                      <span>{take.name}</span>
                      <div className="take-actions">
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: "3px 8px", fontSize: "0.75rem" }}
                          onClick={() => handleDownloadMp3(take)}
                          disabled={exportingTakeId === take.id}
                          title="Export take as .mp3"
                        >
                          <Download size={12} />
                          {exportingTakeId === take.id ? "MP3..." : "MP3"}
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => handleDeleteTake(take.id)}
                          title="Delete take"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <audio controls src={take.url} />
                  </div>
                ))}
              </div>
            )}

            {activeStep3Feature === "reference" && (
              <div className="tool-box">
                <h3>
                  <ListMusic size={15} /> Progression ({activeSong.musicalKey})
                </h3>
                <div className="prog-preview">
                  {generatedChords.map((chord, idx) => (
                    <span key={`${chord}-${idx}`} className="prog-chord-pill">
                      {chord}
                    </span>
                  ))}
                </div>
                <div className="chord-grid">
                  {currentChords.map(({ chord, degree }) => (
                    <div
                      key={chord}
                      className="chord-btn"
                      style={{ cursor: "default" }}
                    >
                      {chord}
                      <span className="chord-degree">{degree}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* PRODUCE YOUR MUSIC */}
      {view === "produce" && (
        <div className="app-layout">
          {renderSongSidebar()}

          <main className="editor-area">
            <div className="song-header">
              <div>
                <h2 className="title-input" style={{ marginBottom: "2px" }}>
                  Produce your Music
                </h2>
                <div className="song-item-meta">
                  {activeSong.title || "Untitled Track"} • {activeSong.musicalKey} •{" "}
                  {activeSong.bpm} BPM
                </div>
              </div>

              <div className="header-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setView("step3")}
                >
                  Back to Record
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setView("step4")}
                >
                  Next: Keep &amp; Share <ArrowRight size={15} />
                </button>
              </div>
            </div>

            <div className="tool-box" style={{ marginBottom: "14px" }}>
              <h3>
                <Disc3 size={16} /> Tracks &amp; Preview
              </h3>

              {currentTakes.length === 0 ? (
                <div className="rhyme-status">
                  No recorded takes yet for this song. Record an instrument or
                  vocal take in <strong>Strum &amp; Sing</strong> first, or move
                  on to <strong>Keep &amp; Share</strong>.
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <div className="take-select-row" style={{ marginBottom: 0 }}>
                    <span className="song-item-meta">Main / Vocal Take:</span>
                    <select
                      className="meta-select"
                      value={activeTake?.id || ""}
                      onChange={(e) => setSelectedTakeId(e.target.value)}
                    >
                      {currentTakes.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="take-select-row" style={{ marginBottom: 0 }}>
                    <span className="song-item-meta">
                      Instrument / Backing Track:
                    </span>
                    <select
                      className="meta-select"
                      value={selectedBackingId}
                      onChange={(e) => setSelectedBackingId(e.target.value)}
                    >
                      <option value="">None (Single Track Only)</option>
                      {instrumentTakes.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {activeTake && (
                    <div>
                      <div
                        className="song-item-meta"
                        style={{ marginBottom: "4px" }}
                      >
                        Main / Vocal: <strong>{activeTake.name}</strong>
                      </div>
                      <audio
                        ref={produceVocalAudioRef}
                        controls
                        src={activeTake.url}
                        style={{ width: "100%" }}
                      />
                    </div>
                  )}

                  {effectiveBackingTake && (
                    <div>
                      <div
                        className="song-item-meta"
                        style={{ marginBottom: "4px" }}
                      >
                        Instrument / Backing:{" "}
                        <strong>{effectiveBackingTake.name}</strong>
                      </div>
                      <audio
                        ref={produceBackingAudioRef}
                        controls
                        src={effectiveBackingTake.url}
                        style={{ width: "100%" }}
                      />
                    </div>
                  )}

                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "8px",
                    }}
                  >
                    {activeTake && effectiveBackingTake && (
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={handlePlayCombinedMix}
                      >
                        <Play size={14} /> Play Both Tracks Together
                      </button>
                    )}

                    {activeTake && (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => handleDownloadMp3(activeTake)}
                        disabled={exportingTakeId === activeTake.id}
                      >
                        <Download size={14} />
                        {exportingTakeId === activeTake.id
                          ? "Exporting MP3..."
                          : "Download Selected as .MP3"}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="prompter-box">
              {activeSong.sections.map((sec) => (
                <div key={sec.id} className="prompter-section">
                  <div
                    className="section-badge"
                    style={{ marginBottom: "6px", display: "inline-block" }}
                  >
                    {sec.type}
                  </div>
                  {sec.lyrics.split("\n").map((line, i) => {
                    const { chordLine, lyricLine } = splitLineChordsAndLyrics(line);
                    return (
                      <div key={i}>
                        {chordLine ? (
                          <div className="chord-above-line">{chordLine}</div>
                        ) : null}
                        <div className="lyric-below-line">{lyricLine || " "}</div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </main>

          <aside className="tools-panel">
            {renderFeaturesSelector(
              produceFeatures,
              activeProduceFeature,
              setActiveProduceFeature
            )}

            {activeProduceFeature === "mixer" && (
              <div className="tool-box mixer-card">
                <h3>
                  <SlidersHorizontal size={15} /> Studio Take Mixer
                </h3>

                <label className="mixer-slider-group">
                  <span className="mixer-slider-label">
                    <span>Voice / Main Volume</span>
                    <strong>{voiceVolume}%</strong>
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="150"
                    step="1"
                    value={voiceVolume}
                    onChange={(e) => setVoiceVolume(Number(e.target.value))}
                  />
                </label>

                <label className="mixer-slider-group">
                  <span className="mixer-slider-label">
                    <span>Instrument / Backing Volume</span>
                    <strong>{instrumentVolume}%</strong>
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="150"
                    step="1"
                    value={instrumentVolume}
                    onChange={(e) => setInstrumentVolume(Number(e.target.value))}
                    disabled={!effectiveBackingTake}
                  />
                </label>

                <label className="mixer-slider-group">
                  <span className="mixer-slider-label">
                    <span>Noise / Rumble Cut (High-Pass)</span>
                    <strong>{noiseCutFreq} Hz</strong>
                  </span>
                  <input
                    type="range"
                    min="20"
                    max="250"
                    step="5"
                    value={noiseCutFreq}
                    onChange={(e) => setNoiseCutFreq(Number(e.target.value))}
                  />
                </label>

                <label className="mixer-slider-group">
                  <span className="mixer-slider-label">
                    <span>Tone / EQ (Warmth ↔ Bright)</span>
                    <strong>
                      {mixerTone > 0 ? `+${mixerTone}` : mixerTone} dB
                    </strong>
                  </span>
                  <input
                    type="range"
                    min="-10"
                    max="10"
                    step="1"
                    value={mixerTone}
                    onChange={(e) => setMixerTone(Number(e.target.value))}
                  />
                </label>

                <label className="mixer-slider-group">
                  <span className="mixer-slider-label">
                    <span>Reverb (Room Wash)</span>
                    <strong>{mixerReverb}%</strong>
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="80"
                    step="1"
                    value={mixerReverb}
                    onChange={(e) => setMixerReverb(Number(e.target.value))}
                  />
                </label>

                <label className="mixer-slider-group">
                  <span className="mixer-slider-label">
                    <span>Echo / Delay</span>
                    <strong>{mixerEcho}%</strong>
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="80"
                    step="1"
                    value={mixerEcho}
                    onChange={(e) => setMixerEcho(Number(e.target.value))}
                  />
                </label>

                <div className="mixer-actions-row">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={resetMixerSettings}
                    disabled={isBouncingMix}
                  >
                    <RotateCcw size={14} /> Reset
                  </button>

                  {activeTake && !isBouncingMix && (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={handleSaveMixedTake}
                    >
                      <Save size={14} />
                      {mixSavedNotice ? "Mixed Take Saved!" : "Save Mixed Take"}
                    </button>
                  )}

                  {isBouncingMix && (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={stopBounceEarly}
                    >
                      <Square size={14} /> Stop &amp; Save Now
                    </button>
                  )}
                </div>
              </div>
            )}

            {activeProduceFeature === "reference" && (
              <div className="tool-box">
                <h3>
                  <ListMusic size={15} /> Progression ({activeSong.musicalKey})
                </h3>
                <div className="prog-preview">
                  {generatedChords.map((chord, idx) => (
                    <span key={`${chord}-${idx}`} className="prog-chord-pill">
                      {chord}
                    </span>
                  ))}
                </div>
                <div className="chord-grid">
                  {currentChords.map(({ chord, degree }) => (
                    <div
                      key={chord}
                      className="chord-btn"
                      style={{ cursor: "default" }}
                    >
                      {chord}
                      <span className="chord-degree">{degree}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* STEP 4 */}
      {view === "step4" && (
        <div className="app-layout two-col">
          {renderSongSidebar()}

          <main className="editor-area">
            <div className="compilation-card">
              <div className="compilation-top">
                <div>
                  <h2 style={{ fontSize: "1.5rem", fontWeight: 700 }}>
                    {activeSong.title || "Untitled Track"}
                  </h2>
                  <div className="song-item-meta">
                    {(activeSong.language || "tl") === "tl"
                      ? "Tagalog / OPM"
                      : "English"}{" "}
                    • Key: <strong>{activeSong.musicalKey}</strong> •{" "}
                    <strong>{activeSong.bpm} BPM</strong>
                  </div>
                </div>

                <div className="header-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setView("produce")}
                  >
                    <Disc3 size={14} /> Produce Music
                  </button>

                  <button
                    type="button"
                    className="btn-primary"
                    onClick={toggleCompilationPlayPause}
                  >
                    {isSongPlaying ? (
                      <>
                        <Pause size={15} /> Pause
                      </>
                    ) : (
                      <>
                        <Play size={15} /> Play
                      </>
                    )}
                  </button>

                  {activeTake && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => handleDownloadMp3(activeTake)}
                      disabled={exportingTakeId === activeTake.id}
                    >
                      <Download size={14} />
                      {exportingTakeId === activeTake.id
                        ? "MP3..."
                        : "Download .MP3"}
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleCopySongSheet}
                  >
                    {copiedSheet ? <Check size={14} /> : <Copy size={14} />}
                    {copiedSheet ? "Copied" : "Copy Sheet"}
                  </button>

                  <button
                    type="button"
                    className="btn-export"
                    onClick={exportSongSheet}
                  >
                    <Download size={15} /> Export .TXT
                  </button>
                </div>
              </div>

              <div className="step4-toolbar">
                <div className="mode-pills">
                  <button
                    type="button"
                    className={`rhyme-tab ${
                      step4Format === "stacked" ? "active" : ""
                    }`}
                    onClick={() => setStep4Format("stacked")}
                  >
                    Stacked Chords
                  </button>
                  <button
                    type="button"
                    className={`rhyme-tab ${
                      step4Format === "inline" ? "active" : ""
                    }`}
                    onClick={() => setStep4Format("inline")}
                  >
                    Inline [Chords]
                  </button>
                  <button
                    type="button"
                    className={`rhyme-tab ${
                      step4Format === "lyricsOnly" ? "active" : ""
                    }`}
                    onClick={() => setStep4Format("lyricsOnly")}
                  >
                    Lyrics Only
                  </button>
                </div>

                {currentTakes.length > 0 && (
                  <div className="take-select-row" style={{ marginBottom: 0 }}>
                    <span className="song-item-meta">Take:</span>
                    <select
                      className="meta-select"
                      value={activeTake?.id || ""}
                      onChange={(e) => {
                        setIsSongPlaying(false);
                        setSelectedTakeId(e.target.value);
                      }}
                    >
                      {currentTakes.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {activeTake && (
                <div style={{ marginBottom: "18px" }}>
                  <div
                    className="song-item-meta"
                    style={{ marginBottom: "6px" }}
                  >
                    Playing ({activeTake.name}):
                  </div>
                  <audio
                    ref={compilationAudioRef}
                    controls
                    src={activeTake.url}
                    onPlay={() => setIsSongPlaying(true)}
                    onPause={() => setIsSongPlaying(false)}
                    onEnded={() => setIsSongPlaying(false)}
                  />
                </div>
              )}

              {activeSong.sections.map((sec) => (
                <div key={sec.id} className="prompter-section">
                  <div
                    className="section-badge"
                    style={{ marginBottom: "6px", display: "inline-block" }}
                  >
                    {sec.type}
                  </div>
                  {sec.lyrics.split("\n").map((line, idx) => {
                    if (step4Format === "lyricsOnly") {
                      return (
                        <div key={idx} className="prompter-line">
                          {stripChordBrackets(line) || " "}
                        </div>
                      );
                    }
                    if (step4Format === "inline") {
                      return (
                        <div key={idx} className="prompter-line">
                          {line || " "}
                        </div>
                      );
                    }
                    const { chordLine, lyricLine } = splitLineChordsAndLyrics(line);
                    return (
                      <div key={idx}>
                        {chordLine ? (
                          <div className="chord-above-line">{chordLine}</div>
                        ) : null}
                        <div className="lyric-below-line">{lyricLine || " "}</div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </main>
        </div>
      )}
    </div>
  );
}