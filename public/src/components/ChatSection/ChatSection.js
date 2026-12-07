import { Route, Routes } from "react-router-dom";
import Header from "../Header/Header";
import InputSection from "../InputSection/InputSection";
import NewChat from "../NewChat/NewChat";
import styles from "./ChatSection.module.css";
import { useSelector } from "react-redux";
import ScrollChat from "../NewChat/ScrollChat/ScrollChat";
import Loader from "../Ui/Loader";
import { getThemeById } from "../../theme/antigemThemes";
import { ThemeWallpaper } from "../../theme/ThemeWallpaper";

const ChatSection = () => {
  const isLoader = useSelector((state) => state.chat.isLoader);
  const isDark = useSelector((state) => state.ui.isDark);
  const lightThemeId = useSelector((state) => state.ui.lightThemeId);
  const darkThemeId = useSelector((state) => state.ui.darkThemeId);
  const activeTheme = getThemeById(isDark ? darkThemeId : lightThemeId, isDark);

  return (
    <div className={styles["chat-section-main"]}>
      <div className={styles["ambient-mesh"]} aria-hidden="true" />
      {activeTheme?.hasArt && (
        <ThemeWallpaper
          themeId={activeTheme.id}
          className={styles["scene-wallpaper"]}
        />
      )}
      <Header />
      {isLoader && <Loader />}

      <main className={styles["chat-stage"]}>
        <Routes>
          <Route path="/" element={<NewChat />} />
          <Route path="/app" element={<ScrollChat />} />
          <Route path="/app/:historyId" element={<ScrollChat />} />
        </Routes>
      </main>

      <div className={styles["bottom-dock"]}>
        <InputSection />
        <div className={styles["warning-text"]}>
          <p>
            Antaryami may display inaccurate info, including about people, so
            double-check its responses.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ChatSection;
