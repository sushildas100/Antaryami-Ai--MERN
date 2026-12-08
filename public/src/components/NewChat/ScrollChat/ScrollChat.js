import styles from "./ScrollChat.module.css";
import { useSelector, useDispatch } from "react-redux";
import React, { useRef, useEffect, Fragment } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getChat } from "../../../store/chat-action";
import ReplyByGemini from "./ReplyByGemini";
import NewChatByGemini from "./NewChatGemini";
import CopyBtn from "../../Ui/CopyBtn";
import SpeakBtn from "../../Ui/SpeakBtn";
import { SparkleIcon, UserAvatarIcon } from "../../Ui/Icons";
import "./ScrollChatModule.css";

const ScrollChat = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { historyId } = useParams();
  const chatRef = useRef(null);
  const chat = useSelector((state) => state.chat.chats);
  const chatHistoryId = useSelector((state) => state.chat.chatHistoryId);
  const userDetails = useSelector((state) => state.user.user);
  const realTimeResponse = localStorage.getItem("realtime") || "no";

  useEffect(() => {
    if (chat.some((c) => c?.error)) {
      navigate("/");
      return;
    }

    if (chat.length === 0 && !historyId) {
      navigate("/");
    } else if (historyId && historyId !== chatHistoryId) {
      dispatch(getChat(historyId));
    } else if (chatHistoryId) {
      navigate(`/app/${chatHistoryId}`);
    }
  }, [dispatch, historyId, chatHistoryId, navigate, chat]);

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [chat]);

  const loadText = (text) => {
    return text
      ?.replace(/\n/g, "<br>")
      ?.replace(/\*\*(.*?)\*\*/g, '<span class="h1-bold">$1</span>')
      ?.replace(/<br>\*/g, "<br><span class='list'>&#9898;</span>")
      ?.replace(/```([\s\S]*?)```/g, (_, codeBlock) => {
        let code = codeBlock
          .replace(/<br>/g, "\n")
          .replace(/</g, "&#60;")
          .replace(/>/g, "&#62;");
        let highlighted = `\`\`\`` + code + `\`\`\``;
        return `<br><pre><code>${highlighted}</code></pre>`;
      })
      ?.replace(/```([\s\S]*?)```/g, "<br><div class='email-div'>$1</div>");
  };

  const lastElemetId = chat[chat.length - 1]?.id;

  const chatSection = chat.map((c) => (
    <Fragment key={c?.id}>
      {!c.error && (
        <div className={styles["single-chat"]}>
          <div className={styles["user-row"]}>
            <div className={styles["user"]}>
              <p>{c.user}</p>
            </div>
            <div className={styles["user-avatar"]}>
              {userDetails?.profileImg && userDetails.profileImg.length > 0 ? (
                <img src={userDetails.profileImg} alt="User" />
              ) : (
                <UserAvatarIcon size={16} />
              )}
            </div>
          </div>

          <div className={styles["gemini"]}>
            <div
              className={`${styles["ai-avatar"]} ${
                c?.isLoader === "yes" ? styles["ai-avatar-loading"] : ""
              }`}
            >
              <SparkleIcon size={18} />
            </div>

            <div className={styles["ai-body"]}>
              {c?.isLoader === "yes" && !c?.gemini ? (
                <div className={styles["thinking-skeleton"]}>
                  <span className={styles["thinking-label"]}>
                    Antaryami is thinking...
                  </span>
                  <div className={styles["shimmer-line"]} />
                  <div
                    className={`${styles["shimmer-line"]} ${styles["shimmer-short"]}`}
                  />
                </div>
              ) : c?.newChat &&
                !c?.gemini.includes("```") &&
                lastElemetId === c?.id &&
                realTimeResponse === "no" ? (
                <ReplyByGemini gemini={loadText(c?.gemini)} />
              ) : (
                <NewChatByGemini gemini={loadText(c?.gemini)} />
              )}

              {c?.gemini?.length > 0 && (
                <div className={styles["ai-actions"]}>
                  <CopyBtn data={c?.gemini} />
                  <SpeakBtn data={c?.gemini} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Fragment>
  ));

  return (
    <div className={styles["scroll-chat-main"]} ref={chatRef}>
      <div className={styles["chat-thread"]}>{chatSection}</div>
    </div>
  );
};

export default ScrollChat;
