import styles from "./InputSection.module.css";
import { sendChatData } from "../../store/chat-action";
import { chatAction } from "../../store/chat";
import { mcpAction } from "../../store/mcp";
import { collectActiveGeminiTools } from "../../mcp/mcpRuntime";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpIcon,
  CheckIcon,
  CloseIcon,
  MicIcon,
  PlugIcon,
} from "../Ui/Icons";
import { useVoiceDictation } from "../../voice/useVoiceDictation";

const formatTimer = (sec) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
};

const InputSection = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const textareaRef = useRef(null);
  const [userInput, setUserInput] = useState("");
  const userInputRef = useRef("");
  userInputRef.current = userInput;

  const previousChat = useSelector((state) => state.chat.previousChat);
  const chatHistoryId = useSelector((state) => state.chat.chatHistoryId);
  const suggestPrompt = useSelector((state) => state.chat.suggestPrompt);
  const mcpServers = useSelector((state) => state.mcp.servers);
  const { mcpTools } = collectActiveGeminiTools(mcpServers);
  const activeMcpToolCount = mcpTools.length;
  const activeMcpServerCount = mcpServers.filter((s) => s.enabled !== false).length;

  const dictation = useVoiceDictation({
    getCurrentText: () => userInputRef.current,
    onTextChange: (nextVal) => setUserInput(nextVal),
    onFinalTranscript: () => {
      if (textareaRef.current) {
        textareaRef.current.focus();
      }
    },
  });

  const adjustHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const maxH = window.innerWidth <= 680 ? 180 : 220;
    el.style.height = `${Math.max(52, Math.min(el.scrollHeight, maxH))}px`;
  }, []);

  const userInputHandler = (e) => {
    if (dictation.error) dictation.clearError();
    setUserInput(e.target.value);
  };

  const clearInputHandler = () => {
    setUserInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "52px";
      textareaRef.current.focus();
    }
  };

  const submitPrompt = () => {
    if (dictation.isListening) {
      dictation.stop();
    }
    if (!userInput.trim()) return;
    dispatch(
      sendChatData({
        user: userInput,
        gemini: "",
        isLoader: "yes",
        previousChat,
        chatHistoryId,
      })
    );
    setUserInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "52px";
    }
    navigate("/app");
  };

  const onSubmitHandler = (e) => {
    e.preventDefault();
    submitPrompt();
  };

  const onKeyDownHandler = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitPrompt();
    }
  };

  useEffect(() => {
    const frame = requestAnimationFrame(() => adjustHeight());
    return () => cancelAnimationFrame(frame);
  }, [userInput, adjustHeight]);

  useEffect(() => {
    if (suggestPrompt.length > 0) {
      setUserInput(suggestPrompt);
      dispatch(chatAction.suggestPromptHandler({ prompt: "" }));
      if (textareaRef.current) {
        textareaRef.current.focus();
      }
    }
  }, [suggestPrompt, dispatch]);

  const hasText = userInput.trim().length > 0;

  return (
    <div className={styles["input-main"]}>
      <form
        onSubmit={onSubmitHandler}
        className={`${styles["input-shell"]} ${
          dictation.isListening ? styles["input-shell-recording"] : ""
        }`}
      >
        <textarea
          ref={textareaRef}
          rows={2}
          onChange={userInputHandler}
          onKeyDown={onKeyDownHandler}
          autoComplete="off"
          placeholder={
            dictation.isListening
              ? "Listening... speak naturally into your microphone"
              : "Ask Antaryami anything — write code, brainstorm ideas, or explore topics..."
          }
          name="prompt"
          value={userInput}
        />

        {dictation.error && (
          <div className={styles["voice-error"]} role="status">
            <span>{dictation.error}</span>
            <button
              type="button"
              onClick={dictation.clearError}
              aria-label="Dismiss voice notice"
            >
              <CloseIcon size={12} />
            </button>
          </div>
        )}

        <div className={styles["composer-bar"]}>
          <div className={styles["composer-meta"]}>
            {dictation.isListening ? (
              <div className={styles["live-voice-strip"]}>
                <span className={styles["rec-dot"]} aria-hidden="true" />
                <div className={styles["eq-bars"]} aria-hidden="true">
                  {dictation.bars.map((val, idx) => (
                    <span
                      key={idx}
                      className={styles["eq-bar"]}
                      style={{ transform: `scaleY(${val.toFixed(2)})` }}
                    />
                  ))}
                </div>
                <span className={styles["rec-timer"]}>
                  {formatTimer(dictation.elapsedSec)}
                </span>
                <button
                  type="button"
                  onClick={dictation.cycleLanguage}
                  className={styles["lang-chip"]}
                  title="Switch dictation language"
                >
                  {dictation.languageLabel}
                </button>
                <button
                  type="button"
                  onClick={dictation.cancel}
                  className={styles["cancel-rec-btn"]}
                  title="Discard voice dictation"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <>
                <span className={styles["composer-badge"]}>
                  <span>Antaryami 2.0</span>
                </span>
                <button
                  type="button"
                  onClick={() => dispatch(mcpAction.toggleModal())}
                  className={`${styles["mcp-pill"]} ${
                    activeMcpToolCount > 0 ? styles["mcp-pill-active"] : ""
                  }`}
                  title="Manage MCP servers & agent tools"
                >
                  <PlugIcon size={12} />
                  <span>
                    MCP{" "}
                    {activeMcpToolCount > 0
                      ? `· ${activeMcpServerCount}/${activeMcpToolCount}`
                      : "· Off"}
                  </span>
                </button>
                <span className={styles["shortcut-hint"]}>
                  Enter to send · Shift+Enter for new line
                </span>
              </>
            )}
          </div>

          <div className={styles["composer-actions"]}>
            {userInput.length > 0 && !dictation.isListening && (
              <button
                type="button"
                onClick={clearInputHandler}
                className={styles["clear-btn"]}
                aria-label="Clear prompt"
              >
                <CloseIcon size={14} />
                <span>Clear</span>
              </button>
            )}

            {dictation.isSupported && (
              <button
                type="button"
                onClick={dictation.toggle}
                className={`${styles["mic-btn"]} ${
                  dictation.isListening ? styles["mic-btn-active"] : ""
                }`}
                aria-label={
                  dictation.isListening
                    ? "Stop voice dictation"
                    : "Voice to text"
                }
                title={
                  dictation.isListening
                    ? "Stop dictation"
                    : "Voice to text"
                }
              >
                {dictation.isListening ? (
                  <CheckIcon size={16} />
                ) : (
                  <MicIcon size={16} />
                )}
              </button>
            )}

            <button
              type="submit"
              disabled={!hasText}
              className={`${styles["send-btn"]} ${
                hasText ? styles["send-btn-active"] : ""
              }`}
              aria-label="Send prompt"
            >
              <ArrowUpIcon size={17} />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default InputSection;
