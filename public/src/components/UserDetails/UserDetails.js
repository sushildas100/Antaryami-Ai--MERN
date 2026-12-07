import styles from "./UserDetails.module.css";
import { uiAction } from "../../store/ui-gemini";
import { useDispatch, useSelector } from "react-redux";
import { logoutHandler } from "../../store/auth-action";
import { useNavigate } from "react-router-dom";
import { CloseIcon, SignOutIcon, UserAvatarIcon } from "../Ui/Icons";

const UserDetails = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const userDetails = useSelector((state) => state.user.user);

  const userDetsilsClose = () => {
    dispatch(uiAction.toggleUserDetailsShow());
  };

  const onLogoutHandler = () => {
    dispatch(logoutHandler());
    navigate("/");
  };

  return (
    <div className={styles["user-main"]}>
      <div className={styles["user-data"]}>
        <p className={styles["email"]}>{userDetails?.email}</p>

        <div className={styles["avatar-ring"]}>
          {userDetails?.profileImg && userDetails.profileImg.length > 0 ? (
            <img
              className={styles["userIcon"]}
              src={userDetails.profileImg}
              alt="user icon"
            />
          ) : (
            <div className={styles["avatar-fallback"]}>
              <UserAvatarIcon size={32} />
            </div>
          )}
        </div>

        <p className={styles["name"]}>
          Hi, {userDetails?.name ? userDetails.name.split(" ")[0] : "User"}
        </p>

        <button
          type="button"
          className={styles["signout"]}
          onClick={onLogoutHandler}
        >
          <SignOutIcon size={17} />
          <span>Sign out</span>
        </button>
      </div>

      <div className={styles["privacy"]}>
        <a href="/">
          <p>Privacy Policy</p>
        </a>
        <span>•</span>
        <a href="/">
          <p>Terms of Service</p>
        </a>
      </div>

      <button
        type="button"
        className={styles["cross"]}
        onClick={userDetsilsClose}
        aria-label="Close account menu"
      >
        <CloseIcon size={17} />
      </button>
    </div>
  );
};

export default UserDetails;
