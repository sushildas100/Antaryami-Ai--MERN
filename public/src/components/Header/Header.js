import styles from "./Header.module.css";
import { useDispatch, useSelector } from "react-redux";
import { uiAction } from "../../store/ui-gemini";
import { commonIcon } from "../../asset";
import { useNavigate } from "react-router-dom";
import { chatAction } from "../../store/chat";
import { continueWithGoogleOauth } from "../../utils/getGoogleOauthUrl";
import {
  MenuIcon,
  PlusIcon,
  UserAvatarIcon,
} from "../Ui/Icons";

const Header = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isNewChat = useSelector((state) => state.chat.newChat);
  const isUserDetails = useSelector((state) => state.ui.isUserDetailsShow);
  const isLogin = useSelector((state) => state.auth.isLogin);
  const userDetails = useSelector((state) => state.user.user);

  const toggleSideBarHandler = () => {
    dispatch(uiAction.toggleSideBar());
  };

  const newChatHandler = () => {
    dispatch(chatAction.replaceChat({ chats: [] }));
    dispatch(chatAction.newChatHandler());
    dispatch(chatAction.chatHistoryIdHandler({ chatHistoryId: "" }));
    navigate("/");
  };

  const userDetailsOpen = () => {
    dispatch(uiAction.toggleUserDetailsShow());
  };

  const loginHandler = () => {
    window.open(continueWithGoogleOauth(), "_self");
  };

  return (
    <header className={styles["header-main"]}>
      <div className={styles["left-section"]}>
        <button
          type="button"
          className={styles["menu-icon"]}
          onClick={toggleSideBarHandler}
          aria-label="Toggle navigation menu"
        >
          <MenuIcon size={20} />
        </button>

        <button
          type="button"
          className={styles["name"]}
          onClick={newChatHandler}
          aria-label="Antaryami home"
        >
          <span>Antaryami</span>
          <span className={styles["model-badge"]}>2.0</span>
        </button>
      </div>

      <div className={styles["right-section"]}>
        {isNewChat ? (
          <button
            type="button"
            onClick={newChatHandler}
            className={styles["plus-icon"]}
            aria-label="Start new chat"
            title="New chat"
          >
            <PlusIcon size={18} />
          </button>
        ) : null}

        {isLogin ? (
          <button
            type="button"
            onClick={userDetailsOpen}
            className={`${styles["user"]} ${
              isUserDetails ? styles["clicked-user"] : ""
            }`}
            aria-label="Account menu"
          >
            {userDetails?.profileImg && userDetails.profileImg.length > 0 ? (
              <img src={userDetails.profileImg} alt={userDetails?.name || "User"} />
            ) : (
              <span className={styles["user-fallback"]}>
                <UserAvatarIcon size={17} />
              </span>
            )}
          </button>
        ) : (
          <button
            type="button"
            className={styles["login"]}
            onClick={loginHandler}
          >
            <img src={commonIcon.googleLogo} alt="Google" />
            <span>Sign in</span>
          </button>
        )}
      </div>
    </header>
  );
};

export default Header;
