import styles from "./UserIntroPrompt.module.css";
import { commonIcon } from "../../asset";
import { useDispatch } from "react-redux";
import { uiAction } from "../../store/ui-gemini";
import { CloseIcon } from "../Ui/Icons";

const UserIntroPrompt = () => {
  const dispatch = useDispatch();

  const crossHndler = () => {
    dispatch(uiAction.userIntroPromptHandler({ introPrompt: false }));
  };

  return (
    <div className={styles["intro-main"]}>
      <div className={styles["intro-top"]}>
        <div className={styles["google-badge"]}>
          <img src={commonIcon.googleBigIcon} alt="Google" />
        </div>
        <button
          type="button"
          className={styles["cross"]}
          onClick={crossHndler}
          aria-label="Dismiss sign in prompt"
        >
          <CloseIcon size={16} />
        </button>
      </div>
      <p>
        Experience limitless conversations! <span>Sign in</span> to unlock
        <span> unlimited chat</span> and browse through your entire chat
        history—more than the last 5 interactions.
      </p>
    </div>
  );
};

export default UserIntroPrompt;
