import "./App.css";
import ChatSection from "./components/ChatSection/ChatSection";
import SettingSection from "./components/SettingSection/SettingSecion";
import Sidebar from "./components/Sidebar/Sidebar";
import { useSelector, useDispatch } from "react-redux";
import { uiAction } from "./store/ui-gemini";
import { useEffect } from "react";
import { getRecentChat } from "./store/chat-action";
import UserDetails from "./components/UserDetails/UserDetails";
import { refreshToken } from "./store/auth-action";
import { loginHandler } from "./store/auth-action";
import { autoDetectLocation } from "./store/user-action";
import UserIntroPrompt from "./components/UserIntroPrompt/UserIntroPrompt";
import FloatingBeep from "./components/Mascot/FloatingBeep";
import PetsSettingsModal from "./components/Mascot/PetsSettingsModal";
import ThemeGallery from "./components/ThemeGallery/ThemeGallery";
import McpManagerModal from "./components/Mcp/McpManagerModal";
import { applyThemeToDocument, getThemeById } from "./theme/antigemThemes";

function App() {
  const dispatch = useDispatch();
  const settingsShow = useSelector((state) => state.ui.isSettingsShow);
  const newChat = useSelector((state) => state.chat.newChat);
  const isDark = useSelector((state) => state.ui.isDark);
  const themeMode = useSelector((state) => state.ui.themeMode);
  const lightThemeId = useSelector((state) => state.ui.lightThemeId);
  const darkThemeId = useSelector((state) => state.ui.darkThemeId);
  const isUserDetails = useSelector((state) => state.ui.isUserDetailsShow);
  const isLogin = useSelector((state) => state.auth.isLogin);
  const isIntroPrompt = useSelector((state) => state.ui.showIntroUserPrompt);
  const isSidebarLong = useSelector((state) => state.ui.isSidebarLong);

  const settingHandler = () => {
    if (settingsShow === true) {
      dispatch(uiAction.toggleSettings());
    }

    if (isUserDetails === true) {
      dispatch(uiAction.toggleUserDetailsShow());
    }
  };

  useEffect(() => {
    const activeId = isDark ? darkThemeId : lightThemeId;
    const activeTheme = getThemeById(activeId, isDark);
    applyThemeToDocument(activeTheme);
  }, [isDark, darkThemeId, lightThemeId]);

  useEffect(() => {
    if (themeMode !== "SYSTEM" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (e) => {
      dispatch(uiAction.syncSystemTheme({ isDark: e.matches }));
    };
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, [themeMode, dispatch]);

  useEffect(() => {
    if (newChat === false) {
      dispatch(getRecentChat());
    }
  }, [dispatch, newChat]);

  useEffect(() => {
    dispatch(loginHandler());
    dispatch(autoDetectLocation());
  }, [dispatch]);

  useEffect(() => {
    const showUserPrompt = setInterval(() => {
      const isShowIntroAlready = localStorage.getItem("isIntroShow") || false;
      if (!isShowIntroAlready) {
        dispatch(uiAction.userIntroPromptHandler({ introPrompt: true }));
        localStorage.setItem("isIntroShow", true);
      }
    }, 2 * 1000);

    return () => clearInterval(showUserPrompt);
  }, [dispatch]);

  useEffect(() => {
    const refreshTokenHandler = setInterval(() => {
      const isLoginLocal = localStorage.getItem("isLogin");
      if (isLoginLocal) {
        dispatch(refreshToken());
      }
    }, 14 * 60 * 1000);

    return () => clearInterval(refreshTokenHandler);
  }, [dispatch]);

  const hasModalBackdrop = settingsShow || (isUserDetails && isLogin);

  return (
    <div className="App">
      <Sidebar />
      {isSidebarLong && (
        <div
          className="sidebar-mobile-backdrop"
          onClick={() => dispatch(uiAction.toggleSideBar())}
        />
      )}
      <ChatSection />
      <SettingSection />
      {isUserDetails && isLogin && <UserDetails />}
      {!isLogin && isIntroPrompt && <UserIntroPrompt />}
      {hasModalBackdrop && (
        <div onClick={settingHandler} className="bg-focus-dark"></div>
      )}
      <ThemeGallery />
      <McpManagerModal />
      <PetsSettingsModal />
      <FloatingBeep />
    </div>
  );
}

export default App;
