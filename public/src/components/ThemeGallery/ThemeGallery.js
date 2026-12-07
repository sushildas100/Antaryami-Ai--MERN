import React, { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { uiAction } from "../../store/ui-gemini";
import { ANTIGEM_THEMES } from "../../theme/antigemThemes";
import { ThemeWallpaper } from "../../theme/ThemeWallpaper";
import {
  AutoThemeIcon,
  CheckIcon,
  CloseIcon,
  MoonIcon,
  PaletteIcon,
  SearchIcon,
  SunIcon,
} from "../Ui/Icons";
import styles from "./ThemeGallery.module.css";

const ThemeCard = ({ theme, selected, onSelect }) => {
  return (
    <button
      type="button"
      className={`${styles["theme-card"]} ${
        selected ? styles["theme-card-selected"] : ""
      }`}
      onClick={() => onSelect(theme)}
      title={theme.about}
    >
      <div
        className={styles["card-preview"]}
        style={{ backgroundColor: theme.bg }}
      >
        {theme.hasArt && (
          <ThemeWallpaper
            themeId={theme.id}
            className={styles["card-wallpaper"]}
          />
        )}

        <div
          className={styles["mini-panel"]}
          style={{ backgroundColor: theme.card }}
        >
          <span
            className={styles["mini-line-lg"]}
            style={{ backgroundColor: theme.text }}
          />
          <span
            className={styles["mini-line-sm"]}
            style={{ backgroundColor: theme.muted }}
          />
          <span
            className={styles["mini-btn"]}
            style={{ backgroundColor: theme.primary }}
          />
        </div>

        <span
          className={styles["mini-bubble"]}
          style={{
            backgroundColor: theme.userBubble || theme.variant,
          }}
        />

        <div className={styles["mini-footer"]}>
          <div
            className={styles["mini-code"]}
            style={{ backgroundColor: theme.codeBg }}
          >
            <span style={{ backgroundColor: theme.syntax[0] }} />
            <span style={{ backgroundColor: theme.syntax[2] }} />
            <span style={{ backgroundColor: theme.syntax[5] }} />
          </div>
          <div className={styles["mini-dots"]}>
            <span style={{ backgroundColor: theme.success }} />
            <span style={{ backgroundColor: theme.warning }} />
            <span style={{ backgroundColor: theme.danger }} />
            <span style={{ backgroundColor: theme.info }} />
          </div>
        </div>

        {theme.recommendedRank === 0 && (
          <span
            className={styles["card-badge"]}
            style={{ backgroundColor: theme.primary, borderColor: theme.bg }}
            title="Default"
          >
            ★
          </span>
        )}
        {theme.hasArt && theme.recommendedRank !== 0 && (
          <span
            className={styles["card-badge"]}
            style={{ backgroundColor: theme.primary, borderColor: theme.bg }}
            title="Scenic wallpaper"
          >
            ✦
          </span>
        )}
      </div>

      <div className={styles["card-meta"]}>
        <div className={styles["card-text"]}>
          <span className={styles["card-name"]}>{theme.name}</span>
          <span className={styles["card-about"]}>{theme.about}</span>
        </div>
        {selected && (
          <span className={styles["selected-check"]}>
            <CheckIcon size={14} />
          </span>
        )}
      </div>
    </button>
  );
};

const ThemeGallery = () => {
  const dispatch = useDispatch();
  const isOpen = useSelector((state) => state.ui.isThemeGalleryOpen);
  const themeMode = useSelector((state) => state.ui.themeMode);
  const lightId = useSelector((state) => state.ui.lightThemeId);
  const darkId = useSelector((state) => state.ui.darkThemeId);

  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");

  const normalized = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    return ANTIGEM_THEMES.filter((t) => {
      if (filter === "DARK" && !t.dark) return false;
      if (filter === "LIGHT" && t.dark) return false;
      if (filter === "WORLDS" && !t.hasArt) return false;
      if (
        normalized &&
        !t.name.toLowerCase().includes(normalized) &&
        !t.about.toLowerCase().includes(normalized)
      ) {
        return false;
      }
      return true;
    });
  }, [filter, normalized]);

  if (!isOpen) return null;

  const darkThemes = filtered.filter((t) => t.dark);
  const lightThemes = filtered.filter((t) => !t.dark);

  const modeOptions = [
    { id: "LIGHT", label: "Light", Icon: SunIcon },
    { id: "DARK", label: "Dark", Icon: MoonIcon },
    { id: "SYSTEM", label: "Auto", Icon: AutoThemeIcon },
  ];

  const handleSelectTheme = (theme) => {
    dispatch(uiAction.selectTheme({ theme }));
  };

  return (
    <div
      className={styles["gallery-backdrop"]}
      onClick={() => dispatch(uiAction.toggleThemeGallery())}
    >
      <div
        className={styles["gallery-modal"]}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Antaryami Theme Gallery"
      >
        <div className={styles["gallery-header"]}>
          <div className={styles["title-group"]}>
            <span className={styles["title-icon"]}>
              <PaletteIcon size={18} />
            </span>
            <div>
              <h3>Themes</h3>
              <p>Tap a theme to preview and apply it across Antaryami</p>
            </div>
          </div>

          <div className={styles["header-controls"]}>
            <div className={styles["mode-toggle"]}>
              {modeOptions.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => dispatch(uiAction.setThemeMode({ mode: id }))}
                  className={`${styles["mode-pill"]} ${
                    themeMode === id ? styles["mode-pill-active"] : ""
                  }`}
                >
                  <Icon size={13} />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              className={styles["close-btn"]}
              onClick={() => dispatch(uiAction.toggleThemeGallery())}
              aria-label="Close themes"
            >
              <CloseIcon size={17} />
            </button>
          </div>
        </div>

        <div className={styles["filter-bar"]}>
          <div className={styles["filter-pills"]}>
            {[
              { id: "ALL", label: `All (${ANTIGEM_THEMES.length})` },
              { id: "DARK", label: "Dark (29)" },
              { id: "LIGHT", label: "Light (15)" },
              { id: "WORLDS", label: "Scenic Worlds (18)" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`${styles["filter-chip"]} ${
                  filter === tab.id ? styles["filter-chip-active"] : ""
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className={styles["search-wrap"]}>
            <SearchIcon size={14} className={styles["search-icon"]} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search themes..."
              aria-label="Search themes"
            />
          </div>
        </div>

        <div className={styles["gallery-scroll"]}>
          {darkThemes.length > 0 && (
            <section className={styles["theme-section"]}>
              <div className={styles["section-head"]}>
                <h4>Dark theme</h4>
                <span>Used in Dark mode and by night in Auto</span>
              </div>
              <div className={styles["theme-grid"]}>
                {darkThemes.map((t) => (
                  <ThemeCard
                    key={t.id}
                    theme={t}
                    selected={t.id === darkId}
                    onSelect={handleSelectTheme}
                  />
                ))}
              </div>
            </section>
          )}

          {lightThemes.length > 0 && (
            <section className={styles["theme-section"]}>
              <div className={styles["section-head"]}>
                <h4>Light theme</h4>
                <span>Used in Light mode and by day in Auto</span>
              </div>
              <div className={styles["theme-grid"]}>
                {lightThemes.map((t) => (
                  <ThemeCard
                    key={t.id}
                    theme={t}
                    selected={t.id === lightId}
                    onSelect={handleSelectTheme}
                  />
                ))}
              </div>
            </section>
          )}

          {darkThemes.length === 0 && lightThemes.length === 0 && (
            <p className={styles["empty-msg"]}>
              No themes matching “{query}”.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ThemeGallery;
