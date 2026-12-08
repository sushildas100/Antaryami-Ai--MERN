import { createSlice } from "@reduxjs/toolkit";
import { DARK_DEFAULT_ID, LIGHT_DEFAULT_ID } from "../theme/antigemThemes";
import {
  DEFAULT_PET_SETTINGS,
  normalizePetSettings,
  PET_POWER_PRESETS,
} from "../components/Mascot/petKinds";

const PET_SETTINGS_STORAGE_KEY = "antaryami_pet_settings_v1";

function loadSavedPetSettings(legacyBeepPalette) {
  try {
    const raw = localStorage.getItem(PET_SETTINGS_STORAGE_KEY);
    if (raw) {
      return normalizePetSettings(JSON.parse(raw), legacyBeepPalette);
    }
  } catch {}
  return normalizePetSettings(DEFAULT_PET_SETTINGS, legacyBeepPalette);
}

function savePetSettings(next) {
  try {
    localStorage.setItem(PET_SETTINGS_STORAGE_KEY, JSON.stringify(next));
  } catch {}
}

const savedTheme = localStorage.getItem("theme");
const savedMode = localStorage.getItem("themeMode");
const savedLightId = localStorage.getItem("lightThemeId") || LIGHT_DEFAULT_ID;
const savedDarkId = localStorage.getItem("darkThemeId") || DARK_DEFAULT_ID;
const savedRealtime = localStorage.getItem("realtime");
const savedBeep = localStorage.getItem("beepEnabled");
const savedBeepPalette = Number(localStorage.getItem("beepPalette") || 0);
const initialBeepPalette = Number.isNaN(savedBeepPalette) ? 0 : savedBeepPalette;
const initialPetSettings = loadSavedPetSettings(initialBeepPalette);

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
  beepPalette: initialBeepPalette,
  petSettings: initialPetSettings,
  isPetsModalOpen: false,
  petSessionHidden: false,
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
      if (state.isBeepEnabled) state.petSessionHidden = false;
      localStorage.setItem("beepEnabled", state.isBeepEnabled ? "yes" : "no");
    },
    setPetEnabled(state, action) {
      state.isBeepEnabled = Boolean(action.payload);
      if (state.isBeepEnabled) state.petSessionHidden = false;
      localStorage.setItem("beepEnabled", state.isBeepEnabled ? "yes" : "no");
    },
    setPetSessionHidden(state, action) {
      state.petSessionHidden = Boolean(action.payload);
    },
    setBeepPalette(state, action) {
      state.beepPalette = action.payload.palette;
      localStorage.setItem("beepPalette", String(state.beepPalette));
      const kind = state.petSettings.kind || "beep";
      state.petSettings.looks = {
        ...state.petSettings.looks,
        [kind]: {
          ...(state.petSettings.looks[kind] || {}),
          palette: state.beepPalette,
        },
      };
      savePetSettings(state.petSettings);
    },
    togglePetsModal(state) {
      state.isPetsModalOpen = !state.isPetsModalOpen;
    },
    setPetsModalOpen(state, action) {
      state.isPetsModalOpen = Boolean(action.payload);
    },
    updatePetSettings(state, action) {
      state.petSettings = normalizePetSettings(
        { ...state.petSettings, ...(action.payload || {}) },
        state.beepPalette
      );
      savePetSettings(state.petSettings);
    },
    setPetKind(state, action) {
      const kind = action.payload;
      state.petSettings = normalizePetSettings(
        { ...state.petSettings, kind },
        state.beepPalette
      );
      savePetSettings(state.petSettings);
    },
    setPetLook(state, action) {
      const { kind, palette, option, nickname } = action.payload || {};
      if (!kind) return;
      const cur = state.petSettings.looks?.[kind] || {};
      const nextLook = {
        ...cur,
        ...(typeof palette === "number" ? { palette } : {}),
        ...(typeof option === "number" ? { option } : {}),
        ...(typeof nickname === "string" ? { nickname: nickname.slice(0, 24) } : {}),
      };
      state.petSettings = normalizePetSettings(
        {
          ...state.petSettings,
          looks: { ...state.petSettings.looks, [kind]: nextLook },
        },
        state.beepPalette
      );
      if (kind === "beep" && typeof palette === "number") {
        state.beepPalette = palette;
        localStorage.setItem("beepPalette", String(palette));
      }
      savePetSettings(state.petSettings);
    },
    resetPetLook(state, action) {
      const kind = action.payload;
      if (!kind) return;
      const nextLooks = { ...(state.petSettings.looks || {}) };
      delete nextLooks[kind];
      state.petSettings = normalizePetSettings(
        { ...state.petSettings, looks: nextLooks },
        0
      );
      savePetSettings(state.petSettings);
    },
    setPetPower(state, action) {
      const preset = PET_POWER_PRESETS.find((p) => p.id === action.payload);
      if (!preset) return;
      state.petSettings = normalizePetSettings(
        {
          ...state.petSettings,
          restAfterS: preset.restAfterS,
          idleFps: preset.idleFps,
          moveFps: preset.moveFps,
        },
        state.beepPalette
      );
      savePetSettings(state.petSettings);
    },
    addPicturePet(state, action) {
      const pack = action.payload;
      if (!pack?.id || !pack?.dataUrl) return;
      const existing = state.petSettings.picturePets || [];
      const filtered = existing.filter((p) => p.id !== pack.id);
      state.petSettings = normalizePetSettings(
        {
          ...state.petSettings,
          kind: "pack",
          packId: pack.id,
          picturePets: [pack, ...filtered],
        },
        state.beepPalette
      );
      savePetSettings(state.petSettings);
    },
    updatePicturePetLook(state, action) {
      const { id, patch } = action.payload || {};
      if (!id) return;
      const cur = state.petSettings.packLooks?.[id] || {};
      state.petSettings = normalizePetSettings(
        {
          ...state.petSettings,
          packLooks: {
            ...(state.petSettings.packLooks || {}),
            [id]: { ...cur, ...(patch || {}) },
          },
        },
        state.beepPalette
      );
      savePetSettings(state.petSettings);
    },
    removePicturePet(state, action) {
      const id = action.payload;
      const remaining = (state.petSettings.picturePets || []).filter(
        (p) => p.id !== id
      );
      const nextLooks = { ...(state.petSettings.packLooks || {}) };
      delete nextLooks[id];
      const resetKind =
        state.petSettings.kind === "pack" && state.petSettings.packId === id
          ? "gemmy"
          : state.petSettings.kind;
      state.petSettings = normalizePetSettings(
        {
          ...state.petSettings,
          kind: resetKind,
          packId:
            state.petSettings.packId === id
              ? remaining[0]?.id || ""
              : state.petSettings.packId,
          picturePets: remaining,
          packLooks: nextLooks,
        },
        state.beepPalette
      );
      savePetSettings(state.petSettings);
    },
    restorePetDefaults(state) {
      const kept = state.petSettings;
      state.petSettings = normalizePetSettings(
        {
          ...DEFAULT_PET_SETTINGS,
          kind: kept.kind,
          looks: kept.looks,
          packId: kept.packId,
          picturePets: kept.picturePets,
          packLooks: kept.packLooks,
        },
        0
      );
      savePetSettings(state.petSettings);
    },
  },
});

export const uiAction = uiCreteSlice.actions;

export default uiCreteSlice.reducer;
