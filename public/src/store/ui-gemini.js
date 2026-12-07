import { createSlice } from "@reduxjs/toolkit";
import { DARK_DEFAULT_ID, LIGHT_DEFAULT_ID } from "../theme/antigemThemes";

const savedTheme = localStorage.getItem("theme");
const savedMode = localStorage.getItem("themeMode");
const savedLightId = localStorage.getItem("lightThemeId") || LIGHT_DEFAULT_ID;
const savedDarkId = localStorage.getItem("darkThemeId") || DARK_DEFAULT_ID;
const savedRealtime = localStorage.getItem("realtime");
const savedBeep = localStorage.getItem("beepEnabled");
const savedBeepPalette = Number(localStorage.getItem("beepPalette") || 0);

const getSystemPrefersDark = () =>
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-color-scheme: dark)").matches;

const initialThemeMode =
  savedMode === "LIGHT" || savedMode === "DARK" || savedMode === "SYSTEM"
    ? savedMode
    : savedTheme === "light"
    ? "LIGHT"
    : "DARK";

const initialIsDark =
  initialThemeMode === "SYSTEM"
    ? getSystemPrefersDark()
    : initialThemeMode === "DARK";

const uiInitialState = {
  isDark: initialIsDark,
  themeMode: initialThemeMode,
  lightThemeId: savedLightId,
  darkThemeId: savedDarkId,
  isThemeGalleryOpen: false,
  isSidebarLong: false,
  isRealTimeResponse: savedRealtime === "yes",
  isSettingsShow: false,
  isAdvanceShow: false,
  isUserDetailsShow: false,
  showIntroUserPrompt: false,
  isBeepEnabled: savedBeep ? savedBeep === "yes" : true,
  beepPalette: Number.isNaN(savedBeepPalette) ? 0 : savedBeepPalette,
};

const uiCreteSlice = createSlice({
  name: "uiSlice",
  initialState: uiInitialState,
  reducers: {
    toggleSideBar(state) {
      state.isSidebarLong = !state.isSidebarLong;
    },
    toggleTheme(state) {
      state.isDark = !state.isDark;
      state.themeMode = state.isDark ? "DARK" : "LIGHT";
      localStorage.setItem("themeMode", state.themeMode);
      localStorage.setItem("theme", state.isDark ? "dark" : "light");
    },
    setThemeMode(state, action) {
      const mode = action.payload.mode;
      state.themeMode = mode;
      localStorage.setItem("themeMode", mode);
      if (mode === "SYSTEM") {
        state.isDark = getSystemPrefersDark();
      } else {
        state.isDark = mode === "DARK";
      }
      localStorage.setItem("theme", state.isDark ? "dark" : "light");
    },
    syncSystemTheme(state, action) {
      if (state.themeMode === "SYSTEM") {
        state.isDark = Boolean(action.payload.isDark);
        localStorage.setItem("theme", state.isDark ? "dark" : "light");
      }
    },
    selectTheme(state, action) {
      const theme = action.payload.theme;
      if (theme.dark) {
        state.darkThemeId = theme.id;
        localStorage.setItem("darkThemeId", theme.id);
      } else {
        state.lightThemeId = theme.id;
        localStorage.setItem("lightThemeId", theme.id);
      }
      if (state.themeMode !== "SYSTEM") {
        state.isDark = theme.dark;
        state.themeMode = theme.dark ? "DARK" : "LIGHT";
        localStorage.setItem("themeMode", state.themeMode);
        localStorage.setItem("theme", state.isDark ? "dark" : "light");
      }
    },
    toggleThemeGallery(state) {
      state.isThemeGalleryOpen = !state.isThemeGalleryOpen;
    },
    toggleRealTimeResponse(state) {
      state.isRealTimeResponse = !state.isRealTimeResponse;
      const realtime = state.isRealTimeResponse ? "yes" : "no";
      localStorage.setItem("realtime", realtime);
    },
    toggleSettings(state) {
      state.isSettingsShow = !state.isSettingsShow;
    },
    toggleAdvanceShow(state) {
      state.isAdvanceShow = !state.isAdvanceShow;
    },
    toggleUserDetailsShow(state) {
      state.isUserDetailsShow = !state.isUserDetailsShow;
    },
    userIntroPromptHandler(state, action) {
      state.showIntroUserPrompt = action.payload.introPrompt;
    },
    toggleBeep(state) {
      state.isBeepEnabled = !state.isBeepEnabled;
      localStorage.setItem("beepEnabled", state.isBeepEnabled ? "yes" : "no");
    },
    setBeepPalette(state, action) {
      state.beepPalette = action.payload.palette;
      localStorage.setItem("beepPalette", String(state.beepPalette));
    },
  },
});

export const uiAction = uiCreteSlice.actions;

export default uiCreteSlice.reducer;
