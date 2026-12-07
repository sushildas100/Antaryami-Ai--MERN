import styles from "./AdvanceGemini.module.css";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { chatAction } from "../../store/chat";
import { uiAction } from "../../store/ui-gemini";
import { CheckIcon, SparkleIcon } from "./Icons";

const AdvanceGemini = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isAdvanceGeminiPrompt = useSelector((state) => state.ui.isAdvanceShow);
  const advanceClass = isAdvanceGeminiPrompt ? "advance-on" : "advance-off";

  const newChatHandler = () => {
    dispatch(chatAction.replaceChat({ chats: [] }));
    dispatch(chatAction.newChatHandler());
    dispatch(chatAction.chatHistoryIdHandler({ chatHistoryId: "" }));
    dispatch(uiAction.toggleAdvanceShow());
    navigate("/");
  };

  return (
    <div className={`${styles["advance-main"]} ${styles[advanceClass]}`}>
      <div className={styles["popover-header"]}>
        <h4>Model</h4>
      </div>

      <button
        type="button"
        className={styles["gemini"]}
        onClick={newChatHandler}
      >
        <div className={styles["model-icon"]}>
          <SparkleIcon size={18} />
        </div>
        <div className={styles["model-info"]}>
          <p className={styles["model-name"]}>Antaryami</p>
          <span className={styles["model-desc"]}>
            Fast, intelligent everyday AI
          </span>
        </div>
        <span className={styles["check-badge"]}>
          <CheckIcon size={15} />
        </span>
      </button>
    </div>
  );
};

export default AdvanceGemini;
