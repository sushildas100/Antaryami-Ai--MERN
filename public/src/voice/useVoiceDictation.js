import { useCallback, useEffect, useRef, useState } from "react";

const getSpeechRecognitionCtor = () => {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
};

export const DICTATION_LANGS = [
  { tag: "auto", label: "Auto" },
  { tag: "en-US", label: "EN-US" },
  { tag: "en-IN", label: "EN-IN" },
  { tag: "hi-IN", label: "हिन्दी" },
];

const resolveBcp47 = (tag) => {
  if (tag && tag !== "auto") return tag;
  if (typeof navigator !== "undefined" && navigator.language) {
    return navigator.language;
  }
  return "en-US";
};

const joinPromptText = (base, spoken) => {
  const cleanSpoken = (spoken || "").replace(/\s+/g, " ").trim();
  if (!cleanSpoken) return base || "";
  const trimmedBase = (base || "").replace(/\s+$/, "");
  if (!trimmedBase) {
    return cleanSpoken.charAt(0).toUpperCase() + cleanSpoken.slice(1);
  }
  const needsSpace = !/[\s\n]$/.test(base || "");
  return `${trimmedBase}${needsSpace ? " " : ""}${cleanSpoken}`;
};

export function useVoiceDictation({
  getCurrentText,
  onTextChange,
  onFinalTranscript,
} = {}) {
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState("");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [bars, setBars] = useState([0.22, 0.35, 0.5, 0.3, 0.45, 0.25, 0.22]);
  const [langIndex, setLangIndex] = useState(0);

  const recognitionRef = useRef(null);
  const restartTimerRef = useRef(null);
  const rafRef = useRef(null);
  const timerRef = useRef(null);
  const activeRef = useRef(false);
  const baseTextRef = useRef("");
  const committedSessionTextRef = useRef("");
  const latestSessionFinalRef = useRef("");
  const pulseBoostRef = useRef(0.35);
  const langRef = useRef(DICTATION_LANGS[0].tag);

  langRef.current = DICTATION_LANGS[langIndex].tag;
  const isSupported = Boolean(getSpeechRecognitionCtor());

  const cleanupTimers = useCallback(() => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startEqualizer = useCallback(() => {
    const startedAt = Date.now();
    setElapsedSec(0);

    timerRef.current = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 250);

    const frame = () => {
      const t = (Date.now() - startedAt) / 1000;
      pulseBoostRef.current = Math.max(0.2, pulseBoostRef.current * 0.92);
      const energy = pulseBoostRef.current;
      const next = [0, 1, 2, 3, 4, 5, 6].map((idx) => {
        const wave = 0.5 + 0.5 * Math.sin(t * 7.6 + idx * 0.95);
        return Math.max(0.16, Math.min(1, 0.18 + energy * wave * 0.8));
      });
      setBars(next);
      rafRef.current = requestAnimationFrame(frame);
    };
    rafRef.current = requestAnimationFrame(frame);
  }, []);

  const launchSession = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor || !activeRef.current) return;

    latestSessionFinalRef.current = "";
    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.lang = resolveBcp47(langRef.current);
    recognitionRef.current = recognition;

    recognition.onsoundstart = () => {
      pulseBoostRef.current = 0.85;
    };

    recognition.onresult = (event) => {
      pulseBoostRef.current = 0.95;
      let sessionFinal = "";
      let sessionInterim = "";

      for (let i = 0; i < event.results.length; i += 1) {
        const segment = event.results[i][0]?.transcript || "";
        if (event.results[i].isFinal) {
          sessionFinal += ` ${segment}`;
        } else {
          sessionInterim += ` ${segment}`;
        }
      }

      latestSessionFinalRef.current = sessionFinal.trim();
      const fullSpoken = [
        committedSessionTextRef.current,
        latestSessionFinalRef.current,
        sessionInterim.trim(),
      ]
        .filter(Boolean)
        .join(" ");

      onTextChange?.(joinPromptText(baseTextRef.current, fullSpoken));
    };

    recognition.onerror = (ev) => {
      const code = ev?.error || "";
      if (code === "no-speech" && activeRef.current) {
        return;
      }
      if (code === "not-allowed" || code === "service-not-allowed") {
        setError("Microphone permission denied. Please allow mic access.");
      } else if (code && code !== "aborted") {
        setError(`Voice input unavailable (${code}).`);
      }
      activeRef.current = false;
      recognitionRef.current = null;
      cleanupTimers();
      setIsListening(false);
    };

    recognition.onend = () => {
      if (latestSessionFinalRef.current) {
        committedSessionTextRef.current = [
          committedSessionTextRef.current,
          latestSessionFinalRef.current,
        ]
          .filter(Boolean)
          .join(" ")
          .trim();
        latestSessionFinalRef.current = "";
      }

      recognitionRef.current = null;

      if (activeRef.current) {
        // Brief pause prevents Android audio-capture contention on continuous restarts
        restartTimerRef.current = setTimeout(() => {
          if (activeRef.current) {
            launchSession();
          }
        }, 120);
        return;
      }

      cleanupTimers();
      setIsListening(false);
      if (committedSessionTextRef.current) {
        onFinalTranscript?.(committedSessionTextRef.current);
      }
    };

    try {
      recognition.start();
    } catch (err) {
      activeRef.current = false;
      recognitionRef.current = null;
      cleanupTimers();
      setIsListening(false);
      setError(err?.message || "Could not start voice dictation.");
    }
  }, [cleanupTimers, onFinalTranscript, onTextChange]);

  const start = useCallback(() => {
    if (!isSupported) {
      setError("Voice-to-text requires Chrome, Edge, or Safari.");
      return;
    }
    if (activeRef.current) return;

    baseTextRef.current =
      typeof getCurrentText === "function" ? getCurrentText() : "";
    committedSessionTextRef.current = "";
    latestSessionFinalRef.current = "";
    pulseBoostRef.current = 0.55;
    activeRef.current = true;
    setError("");
    setIsListening(true);

    startEqualizer();
    launchSession();
  }, [getCurrentText, isSupported, launchSession, startEqualizer]);

  const stop = useCallback(() => {
    activeRef.current = false;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        cleanupTimers();
        setIsListening(false);
      }
    } else {
      cleanupTimers();
      setIsListening(false);
    }
  }, [cleanupTimers]);

  const cancel = useCallback(() => {
    activeRef.current = false;
    cleanupTimers();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current = null;
    }
    committedSessionTextRef.current = "";
    latestSessionFinalRef.current = "";
    setIsListening(false);
    setError("");
    onTextChange?.(baseTextRef.current);
  }, [cleanupTimers, onTextChange]);

  const toggle = useCallback(() => {
    if (activeRef.current) {
      stop();
    } else {
      start();
    }
  }, [start, stop]);

  const cycleLanguage = useCallback(() => {
    const nextIdx = (langIndex + 1) % DICTATION_LANGS.length;
    setLangIndex(nextIdx);
    langRef.current = DICTATION_LANGS[nextIdx].tag;

    if (activeRef.current && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
  }, [langIndex]);

  useEffect(() => {
    return () => {
      activeRef.current = false;
      cleanupTimers();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.abort();
        } catch {}
      }
    };
  }, [cleanupTimers]);

  return {
    isSupported,
    isListening,
    error,
    clearError: () => setError(""),
    elapsedSec,
    bars,
    languageLabel: DICTATION_LANGS[langIndex].label,
    cycleLanguage,
    start,
    stop,
    cancel,
    toggle,
  };
}
