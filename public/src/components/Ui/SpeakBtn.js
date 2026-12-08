import styles from "./CopyBtn.module.css";
import { useEffect, useRef, useState } from "react";
import { StopIcon, VolumeIcon } from "./Icons";

const markdownToSpeech = (rawText) => {
  if (!rawText) return "";
  return String(rawText)
    .replace(/<[^>]+>/g, " ")
    .replace(/```[\s\S]*?```/g, " Code snippet omitted. ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/[*_~#>]+/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
};

const SpeakBtn = ({ data }) => {
  const [speaking, setSpeaking] = useState(false);
  const tokenRef = useRef(0);

  const stopPlayback = () => {
    tokenRef.current += 1;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    setSpeaking(false);
  };

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {}
      }
    };
  }, []);

  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }

  const toggleSpeak = () => {
    if (speaking) {
      stopPlayback();
      return;
    }

    const cleanText = markdownToSpeech(data);
    if (!cleanText) return;

    window.speechSynthesis.cancel();
    const myToken = ++tokenRef.current;
    const sentences =
      cleanText
        .match(/[^.!?]+[.!?]+|[^.!?]+$/g)
        ?.map((s) => s.trim())
        .filter(Boolean) || [cleanText];

    let idx = 0;
    const speakNext = () => {
      if (myToken !== tokenRef.current) return;
      if (idx >= sentences.length) {
        setSpeaking(false);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(sentences[idx]);
      utterance.lang = navigator.language || "en-US";
      utterance.onstart = () => {
        if (myToken === tokenRef.current) setSpeaking(true);
      };
      utterance.onend = () => {
        if (myToken !== tokenRef.current) return;
        idx += 1;
        speakNext();
      };
      utterance.onerror = () => {
        if (myToken === tokenRef.current) setSpeaking(false);
      };
      window.speechSynthesis.speak(utterance);
    };

    setSpeaking(true);
    speakNext();
  };

  return (
    <button
      type="button"
      onClick={toggleSpeak}
      className={`${styles["copy-icon"]} ${
        speaking ? styles["copy-icon-copied"] : ""
      }`}
      aria-label={speaking ? "Stop listening" : "Listen to response"}
      title={speaking ? "Stop reading" : "Listen"}
    >
      {speaking ? <StopIcon size={13} /> : <VolumeIcon size={14} />}
      <span>{speaking ? "Stop" : "Listen"}</span>
    </button>
  );
};

export default SpeakBtn;
