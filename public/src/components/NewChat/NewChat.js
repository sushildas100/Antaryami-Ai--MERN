import styles from "./NewChat.module.css";
import PromptSection from "./PromptSection/PromptSection";
import { useSelector, useDispatch } from "react-redux";
import { uiAction } from "../../store/ui-gemini";
import { SparkleIcon } from "../Ui/Icons";

const NewChat = () => {
  const dispatch = useDispatch();
  const isSideBarLong = useSelector((state) => state.ui.isSidebarLong);
  const userDetails = useSelector((state) => state.user.user);

  const sideBarCloseHandler = () => {
    if (isSideBarLong === true && window.innerWidth <= 960) {
      dispatch(uiAction.toggleSideBar());
    }
  };

  const firstName = userDetails?.name ? userDetails.name.split(" ")[0] : "User";

  return (
    <div className={styles["newchat-main"]} onClick={sideBarCloseHandler}>
      <div className={styles["text-section"]}>
        <div className={styles["hero-pill"]}>
          <SparkleIcon size={14} />
          <span>Antaryami Workspace</span>
        </div>
        <h1>Hello, {firstName}.</h1>
        <h2>How can I help you today?</h2>
      </div>
      <PromptSection />
    </div>
  );
};

export default NewChat;
