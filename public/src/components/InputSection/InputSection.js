import styles from "./InputSection.module.css";
import { sendChatData } from "../../store/chat-action";
import { chatAction } from "../../store/chat";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { ArrowUpIcon, CloseIcon } from "../Ui/Icons";

const InputSection = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const textareaRef = useRef(null);
  const [userInput, setUserInput] = useState("");
  const previousChat = useSelector((state) => state.chat.previousChat);
  const chatHistoryId = useSelector((state) => state.chat.chatHistoryId);
  const suggestPrompt = useSelector((state) => state.chat.suggestPrompt);

  const adjustHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const maxH = window.innerWidth <= 680 ? 180 : 220;
    el.style.height = `${Math.max(52, Math.min(el.scrollHeight, maxH))}px`;
  }, []);

  const userInputHandler = (e) => {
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
      <form onSubmit={onSubmitHandler} className={styles["input-shell"]}>
        <textarea
          ref={textareaRef}
          rows={2}
          onChange={userInputHandler}
          onKeyDown={onKeyDownHandler}
          autoComplete="off"
          placeholder="Ask Antaryami anything — write code, brainstorm ideas, or explore topics..."
          name="prompt"
          value={userInput}
        />

        <div className={styles["composer-bar"]}>
          <div className={styles["composer-meta"]}>
            <span className={styles["composer-badge"]}>
              <span>Antaryami 2.0</span>
            </span>
            <span className={styles["shortcut-hint"]}>
              Enter to send · Shift+Enter for new line
            </span>
          </div>

          <div className={styles["composer-actions"]}>
            {userInput.length > 0 && (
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
