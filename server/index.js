import { useState } from "react";
import { Sparkles, Copy, Check, CornerDownLeft } from "lucide-react";

const SAMPLE_DRAFTS = {
  tl: [
    "Nakaupo sa dilim, hawak pa rin ang lamig\nNg mga salitang hindi nasabi nang mabilis",
    "Bawat patak ng ulan ay may dalang paalam\nPero puso ko pa rin ang ayaw matutong mag-abang",
  ],
  en: [
    "Tracing old messages under a pale streetlamp glow\nHolding onto every word I never let you know",
    "Rain taps a quiet rhythm against the windowpane\nWhile I learn how to breathe without the ache again",
  ],
};

export default function AiLyricBot({
  language = "tl",
  sectionType = "VERSE",
  onInsertLines,
}) {
  const [idea, setIdea] = useState("");
  const [vibe, setVibe] = useState("OPM Hugot");
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!idea.trim()) return;

    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/lyric-bot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idea: idea.trim(),
          language,
          vibe,
          sectionType,
        }),
      });

      if (!res.ok) {
        throw new Error("Backend request failed");
      }

      const data = await res.json();
      setSuggestions(Array.isArray(data.options) ? data.options : []);
    } catch {
      const base = SAMPLE_DRAFTS[language] || SAMPLE_DRAFTS.tl;
      setSuggestions(base.map((lines) => `[${vibe}] ${lines}`));
      setErrorMsg(
        "Server not running or unreachable—showing local sample lines so you can still test Copy/Insert."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1500);
    } catch {
      setErrorMsg("Clipboard access blocked by browser.");
    }
  };

  return (
    <div className="tool-box">
      <h3>
        <Sparkles size={15} />{" "}
        {language === "tl" ? "AI Lyric Helper" : "AI Lyric Helper"}
      </h3>

      <form
        onSubmit={handleGenerate}
        style={{ display: "flex", flexDirection: "column", gap: "8px" }}
      >
        <textarea
          className="lyric-textarea"
          style={{ minHeight: "72px", fontSize: "0.84rem", lineHeight: 1.45 }}
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          placeholder={
            language === "tl"
              ? "Ilagay ang ideya o nararamdaman mo (hal. miss ko siya pag umuulan)..."
              : "Describe your raw idea or feeling..."
          }
        />

        <div style={{ display: "flex", gap: "8px" }}>
          <select
            className="prog-select"
            value={vibe}
            onChange={(e) => setVibe(e.target.value)}
          >
            <option value="OPM Hugot">OPM Hugot</option>
            <option value="Warm Ballad">Warm Ballad</option>
            <option value="Indie / Folk">Indie / Folk</option>
            <option value="Upbeat Pop">Upbeat Pop</option>
          </select>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Writing..." : "Draft Lyrics"}
          </button>
        </div>
      </form>

      {errorMsg && (
        <div className="rhyme-status" style={{ marginTop: "8px" }}>
          {errorMsg}
        </div>
      )}

      {suggestions.length > 0 && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            marginTop: "10px",
          }}
        >
          {suggestions.map((option, idx) => (
            <div
              key={idx}
              className="scrap-item"
              style={{ flexDirection: "column", alignItems: "stretch" }}
            >
              <div style={{ whiteSpace: "pre-line", marginBottom: "8px" }}>
                {option}
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "6px",
                }}
              >
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => handleCopy(option, idx)}
                >
                  {copiedIdx === idx ? (
                    <Check size={13} />
                  ) : (
                    <Copy size={13} />
                  )}
                  {copiedIdx === idx ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => onInsertLines(`${option}\n`)}
                >
                  <CornerDownLeft size={13} /> Insert
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}