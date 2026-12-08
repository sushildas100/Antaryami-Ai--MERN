import styles from "./SettingSection.module.css";
import ToggleButton from "./ToggleButton";
import { useSelector, useDispatch } from "react-redux";
import { uiAction } from "../../store/ui-gemini";
import { mcpAction } from "../../store/mcp";
import { collectActiveGeminiTools } from "../../mcp/mcpRuntime";
import {
  getPetDisplayName,
  getPetLook,
  getPetMeta,
  getPetSpecialLabel,
  PET_KINDS,
} from "../Mascot/petKinds";
import { ANTIGEM_THEMES, getThemeById } from "../../theme/antigemThemes";
import {
  AutoThemeIcon,
  BoltIcon,
  CloseIcon,
  LinkIcon,
  MoonIcon,
  PaletteIcon,
  PlugIcon,
  SunIcon,
} from "../Ui/Icons";

const SettingSection = () => {
  const dispatch = useDispatch();
  const themeMode = useSelector((state) => state.ui.isDark);
  const modeType = useSelector((state) => state.ui.themeMode);
  const lightId = useSelector((state) => state.ui.lightThemeId);
  const darkId = useSelector((state) => state.ui.darkThemeId);
  const realTimeMode = useSelector((state) => state.ui.isRealTimeResponse);
  const isSettingsShow = useSelector((state) => state.ui.isSettingsShow);
  const isBeepEnabled = useSelector((state) => state.ui.isBeepEnabled);
  const petSettings = useSelector((state) => state.ui.petSettings);
  const petKind = petSettings?.kind || "beep";
  const petMeta = getPetMeta(petKind);
  const petLook = getPetLook(petSettings, petKind);
  const petDisplayName = getPetDisplayName(petSettings, petKind);
  const petSpecialLabel = getPetSpecialLabel(petSettings, petKind);
  const mcpServers = useSelector((state) => state.mcp.servers);
  const mcpApprovalPolicy = useSelector((state) => state.mcp.approvalPolicy);
  const mcpToolCount = collectActiveGeminiTools(mcpServers).mcpTools.length;
  const mcpServerCount = mcpServers.filter((s) => s.enabled !== false).length;

  const activeTheme = getThemeById(
    themeMode ? darkId : lightId,
    themeMode
  );

  const themeHandler = () => {
    dispatch(uiAction.toggleTheme());
  };

  const realTimeResponseHandler = () => {
    dispatch(uiAction.toggleRealTimeResponse());
  };

  const beepToggleHandler = () => {
    dispatch(uiAction.toggleBeep());
  };

  const closeSettingsHandler = () => {
    dispatch(uiAction.toggleSettings());
  };

  const openThemesGallery = () => {
    dispatch(uiAction.toggleSettings());
    dispatch(uiAction.toggleThemeGallery());
  };

  const openMcpModal = () => {
    dispatch(uiAction.toggleSettings());
    dispatch(mcpAction.toggleModal());
  };

  const openPetsModal = () => {
    dispatch(uiAction.toggleSettings());
    dispatch(uiAction.setPetsModalOpen(true));
  };

  const settingShow = isSettingsShow ? "settngs-show" : "settings-hide";
  const theme = themeMode ? "dark" : "light";
  const realTimeTheme = realTimeMode ? "dark" : "light";
  const beepTheme = isBeepEnabled ? "dark" : "light";

  return (
    <div className={`${styles["setting-main"]} ${styles[settingShow]}`}>
      <div className={styles["title"]}>
        <h4>Settings</h4>
        <button
          type="button"
          className={styles["close-btn"]}
          onClick={closeSettingsHandler}
          aria-label="Close settings"
        >
          <CloseIcon size={16} />
        </button>
      </div>

      <div className={styles["mode-row"]}>
        {[
          { id: "LIGHT", label: "Light", Icon: SunIcon },
          { id: "DARK", label: "Dark", Icon: MoonIcon },
          { id: "SYSTEM", label: "Auto", Icon: AutoThemeIcon },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => dispatch(uiAction.setThemeMode({ mode: id }))}
            className={`${styles["mode-pill"]} ${
              modeType === id ? styles["mode-pill-active"] : ""
            }`}
          >
            <Icon size={13} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className={styles["theme"]} onClick={openThemesGallery}>
        <span className={styles["option-icon"]}>
          <PaletteIcon size={17} />
        </span>
        <div className={styles["theme-label-wrap"]}>
          <p>Themes</p>
          <span className={styles["theme-sub"]}>
            {activeTheme.name} · {ANTIGEM_THEMES.length} styles
          </span>
        </div>
        <span
          className={styles["theme-swatch"]}
          style={{
            background: `linear-gradient(135deg, ${activeTheme.bg} 45%, ${activeTheme.primary} 100%)`,
          }}
        />
      </div>

      <div className={styles["theme"]} onClick={openMcpModal}>
        <span className={styles["option-icon"]}>
          <PlugIcon size={17} />
        </span>
        <div className={styles["theme-label-wrap"]}>
          <p>MCP Servers</p>
          <span className={styles["theme-sub"]}>
            {mcpServerCount} active · {mcpToolCount} tools ·{" "}
            {mcpApprovalPolicy === "ask" ? "Ask first" : "Auto-run"}
          </span>
        </div>
      </div>

      <div className={styles["public-link"]}>
        <span className={styles["option-icon"]}>
          <LinkIcon size={17} />
        </span>
        <p>Your public links</p>
      </div>

      <div className={styles["theme"]} onClick={themeHandler}>
        <span className={styles["option-icon"]}>
          <MoonIcon size={17} />
        </span>
        <p>Dark theme</p>
        <ToggleButton theme={theme} onClick={themeHandler} mode={themeMode} />
      </div>

      <div className={styles["real-time"]} onClick={realTimeResponseHandler}>
        <span className={styles["option-icon"]}>
          <BoltIcon size={17} />
        </span>
        <p>Real-time responses</p>
        <ToggleButton
          theme={realTimeTheme}
          onClick={realTimeResponseHandler}
          mode={realTimeMode}
        />
      </div>

      <div className={styles["theme"]} onClick={openPetsModal}>
        <span className={styles["option-icon"]}>{petMeta.emoji}</span>
        <div className={styles["theme-label-wrap"]}>
          <p>Pets</p>
          <span className={styles["theme-sub"]}>
            {petDisplayName} · {PET_KINDS.length} pets · look & behaviour
          </span>
        </div>
        <div onClick={(e) => e.stopPropagation()}>
          <ToggleButton
            theme={beepTheme}
            onClick={beepToggleHandler}
            mode={isBeepEnabled}
          />
        </div>
      </div>

      {isBeepEnabled && (
        <>
          {petKind !== "pack" && (
            <div className={styles["palette-row"]}>
              {petMeta.palettes.map((pal, idx) => (
                <button
                  key={pal.name}
                  type="button"
                  onClick={() =>
                    dispatch(uiAction.setPetLook({ kind: petKind, palette: idx }))
                  }
                  className={`${styles["palette-chip"]} ${
                    petLook.palette === idx ? styles["palette-chip-active"] : ""
                  }`}
                >
                  <span>{pal.name}</span>
                </button>
              ))}
            </div>
          )}

          <div className={styles["try-row"]}>
            {[
              { id: "wave", label: "👋 Hi" },
              {
                id: "special",
                label: `${petMeta.specialEmoji} ${petSpecialLabel}`,
              },
              { id: "treat", label: `${petMeta.treatEmoji} Treat` },
              { id: "dance", label: "💃 Dance" },
              { id: "spin", label: "🌀 Spin" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={styles["palette-chip"]}
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent("antaryami:beep-action", {
                      detail: { action: item.id },
                    })
                  )
                }
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              className={`${styles["palette-chip"]} ${styles["palette-chip-active"]}`}
              onClick={openPetsModal}
            >
              🐾 All 8 Pets & Settings…
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default SettingSection;
