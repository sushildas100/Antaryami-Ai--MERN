import styles from "./Sidebar.module.css";
import { commonIcon } from "../../asset";
import { useSelector, useDispatch } from "react-redux";
import { uiAction } from "../../store/ui-gemini";
import { useEffect, useState } from "react";
import { chatAction } from "../../store/chat";
import { mcpAction } from "../../store/mcp";
import { collectActiveGeminiTools } from "../../mcp/mcpRuntime";
import { Link, useNavigate } from "react-router-dom";
// import { autoDetectLocation } from "../../store/user-action";
import { getThemeById } from "../../theme/antigemThemes";
import {
  ActivityIcon,
  AutoThemeIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CloseIcon,
  MenuIcon,
  MessageIcon,
  MoonIcon,
  PaletteIcon,
  PlugIcon,
  PlusIcon,
  SearchIcon,
  SettingsIcon,
  SunIcon,
} from "../Ui/Icons";

const Sidebar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isSidebarLong = useSelector((state) => state.ui.isSidebarLong);
  const isNewChat = useSelector((state) => state.chat.newChat);
  const recentChat = useSelector((state) => state.chat.recentChat);
  const isDark = useSelector((state) => state.ui.isDark);
  const themeMode = useSelector((state) => state.ui.themeMode);
  const lightThemeId = useSelector((state) => state.ui.lightThemeId);
  const darkThemeId = useSelector((state) => state.ui.darkThemeId);
  const mcpServers = useSelector((state) => state.mcp.servers);
  const mcpToolCount = collectActiveGeminiTools(mcpServers).mcpTools.length;
  const mcpServerCount = mcpServers.filter((s) => s.enabled !== false).length;
  const isBeepEnabled = useSelector((state) => state.ui.isBeepEnabled);
  const isRealTimeResponse = useSelector(
    (state) => state.ui.isRealTimeResponse
  );

  const [isShowMore, setisShowMore] = useState(false);
  const [isActivityOpen, setIsActivityOpen] = useState(false);
  const [isActiveChat, setIsActiveChat] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [creatorSpark, setCreatorSpark] = useState(false);

  const chatHistoryId = useSelector((state) => state.chat.chatHistoryId);
  // const location = useSelector((state) => state.user.location);
  const activeTheme = getThemeById(isDark ? darkThemeId : lightThemeId, isDark);

  const sideBarWidthHandler = () => {
    dispatch(uiAction.toggleSideBar());
  };

  const showMoreHandler = () => {
    setisShowMore((pre) => !pre);
  };

  useEffect(() => {
    const id = chatHistoryId || "";
    setIsActiveChat(id);
  }, [chatHistoryId]);

  const closeSidebarOnMobile = () => {
    if (window.innerWidth <= 960 && isSidebarLong) {
      dispatch(uiAction.toggleSideBar());
    }
  };

  const focusPromptComposer = () => {
    closeSidebarOnMobile();
    setTimeout(() => {
      document.querySelector('textarea[name="prompt"]')?.focus();
    }, 120);
  };

  const settingsHandler = (e) => {
    dispatch(uiAction.toggleSettings());
    if (e.view && e.view.innerWidth <= 960) {
      dispatch(uiAction.toggleSideBar());
    }
  };

  const themesHandler = (e) => {
    dispatch(uiAction.toggleThemeGallery());
    if (e.view && e.view.innerWidth <= 960) {
      dispatch(uiAction.toggleSideBar());
    }
  };

  const mcpHandler = (e) => {
    dispatch(mcpAction.toggleModal());
    if (e.view && e.view.innerWidth <= 960) {
      dispatch(uiAction.toggleSideBar());
    }
  };

  const cycleThemeMode = (e) => {
    e.stopPropagation();
    const order = ["DARK", "LIGHT", "SYSTEM"];
    const next = order[(order.indexOf(themeMode) + 1) % order.length];
    dispatch(uiAction.setThemeMode({ mode: next }));
  };

  const newChatHandler = () => {
    dispatch(chatAction.replaceChat({ chats: [] }));
    dispatch(chatAction.newChatHandler());
    dispatch(chatAction.chatHistoryIdHandler({ chatHistoryId: "" }));
    navigate("/");
    focusPromptComposer();
  };

  const handleActivityClick = () => {
    if (!isSidebarLong) {
      dispatch(uiAction.toggleSideBar());
      setIsActivityOpen(true);
      return;
    }
    setIsActivityOpen((prev) => !prev);
  };

  const sideBarWidthClass = isSidebarLong ? "side-bar-long" : "side-bar-sort";

  // const updateLocationHandler = () => {
  //   dispatch(autoDetectLocation(true));
  // };

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const filteredChats = normalizedQuery
    ? recentChat.filter((chat) =>
        (chat.title || "").toLowerCase().includes(normalizedQuery)
      )
    : recentChat;

  const visibleChats =
    normalizedQuery || isShowMore ? filteredChats : filteredChats.slice(0, 5);

  const ModeIcon =
    themeMode === "SYSTEM"
      ? AutoThemeIcon
      : themeMode === "LIGHT"
      ? SunIcon
      : MoonIcon;

  const renderChatItem = (chat) => (
    <Link
      to={`/app/${chat._id}`}
      key={chat._id}
      onClick={() => {
        setIsActiveChat(chat._id);
        closeSidebarOnMobile();
      }}
    >
      <div
        className={`${styles["recent-chat"]} ${
          isActiveChat === chat._id ? styles["active-recent-chat"] : ""
        }`}
      >
        <MessageIcon size={15} className={styles["chat-item-icon"]} />
        <p>{chat.title}</p>
      </div>
    </Link>
  );

  return (
    <aside className={`${styles["sidebar-main"]} ${styles[sideBarWidthClass]}`}>
      <div className={styles["sidebar-top"]}>
        {isSidebarLong && (
          <span className={styles["top-spacer"]} aria-hidden="true" />
        )}
        {isSidebarLong && (
          <div
            className={styles["sidebar-brand"]}
            onClick={newChatHandler}
            role="button"
            tabIndex={0}
            aria-label="Antaryami home"
          >
            <img
              src={commonIcon.antaryamiLogo}
              alt="Antaryami"
              className={styles["sidebar-logo-img"]}
            />
          </div>
        )}

        <button
          type="button"
          className={styles["menu-icon"]}
          onClick={sideBarWidthHandler}
          aria-label={isSidebarLong ? "Collapse menu" : "Expand menu"}
          data-tooltip={isSidebarLong ? "Collapse menu" : "Expand menu"}
        >
          <span className={styles["desktop-toggle-icon"]}>
            <MenuIcon size={19} />
          </span>
          <span className={styles["mobile-close-icon"]}>
            <CloseIcon size={19} />
          </span>
        </button>
      </div>

      <div className={styles["new-chat-wrap"]}>
        <button
          type="button"
          onClick={newChatHandler}
          className={`${styles["pluc-icon"]} ${
            isNewChat ? styles["new-plus-icon"] : styles["old-plus-icon"]
          }`}
          data-tooltip={isNewChat ? "New chat" : "Start writing"}
        >
          <span className={styles["plus-badge"]}>
            <PlusIcon size={16} />
          </span>
          {isSidebarLong && <span>New chat</span>}
          {isSidebarLong && (
            <span className={styles["new-chat-hint"]}>
              {isNewChat ? "Fresh" : "Ready"}
            </span>
          )}
        </button>
      </div>

      {!isSidebarLong && <div className={styles["rail-divider"]} />}

      <div className={styles["recent-chat-section"]}>
        {isSidebarLong && (
          <div className={styles["recent-chat-main"]}>
            <div className={styles["recent-header"]}>
              <p className={styles["section-label"]}>Recent</p>
              {recentChat.length > 0 && (
                <span className={styles["recent-count"]}>
                  {recentChat.length}
                </span>
              )}
            </div>

            {recentChat.length > 0 && (
              <div className={styles["search-box"]}>
                <SearchIcon size={14} className={styles["search-icon"]} />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search chats..."
                  aria-label="Search recent chats"
                />
                {searchTerm.length > 0 && (
                  <button
                    type="button"
                    className={styles["search-clear"]}
                    onClick={() => setSearchTerm("")}
                    aria-label="Clear search"
                  >
                    <CloseIcon size={13} />
                  </button>
                )}
              </div>
            )}

            {recentChat.length === 0 ? (
              <button
                type="button"
                className={styles["empty-recent-card"]}
                onClick={focusPromptComposer}
              >
                <div className={styles["empty-head"]}>
                  <MessageIcon size={17} className={styles["empty-icon"]} />
                  <span className={styles["empty-cta"]}>Start chatting</span>
                </div>
                <p className={styles["empty-title"]}>No conversations yet</p>
                <p className={styles["empty-recent"]}>
                  Tap here to jump into the prompt box, or sign in to sync your
                  history.
                </p>
              </button>
            ) : visibleChats.length === 0 ? (
              <p className={styles["empty-recent"]}>
                No chats matching “{searchTerm}”.
              </p>
            ) : (
              <>
                {visibleChats.map(renderChatItem)}
                {!normalizedQuery && filteredChats.length > 5 && (
                  <button
                    type="button"
                    className={styles["show-more"]}
                    onClick={showMoreHandler}
                  >
                    {isShowMore ? (
                      <ChevronUpIcon size={15} />
                    ) : (
                      <ChevronDownIcon size={15} />
                    )}
                    <span>
                      {isShowMore
                        ? "Show less"
                        : `Show ${filteredChats.length - 5} more`}
                    </span>
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>

      <div className={styles["settings-section"]}>
        <button
          type="button"
          className={`${styles["utility-btn"]} ${
            isActivityOpen && isSidebarLong ? styles["utility-btn-active"] : ""
          }`}
          onClick={handleActivityClick}
          data-tooltip="Activity"
          aria-expanded={isActivityOpen}
        >
          <span className={styles["utility-left"]}>
            <ActivityIcon size={18} className={styles["activity-icon"]} />
            {isSidebarLong && <span>Activity</span>}
          </span>
          {isSidebarLong && (
            <ChevronUpIcon
              size={14}
              className={`${styles["utility-chevron"]} ${
                isActivityOpen ? styles["utility-chevron-open"] : ""
              }`}
            />
          )}
        </button>

        {isSidebarLong && isActivityOpen && (
          <div className={styles["activity-drawer"]}>
            <div className={styles["activity-row"]}>
              <span>Saved chats</span>
              <span className={styles["stat-badge"]}>{recentChat.length}</span>
            </div>

            <div className={styles["activity-row"]}>
              <span>Beep bot</span>
              <button
                type="button"
                onClick={() => dispatch(uiAction.toggleBeep())}
                className={`${styles["mini-toggle"]} ${
                  isBeepEnabled ? styles["mini-toggle-on"] : ""
                }`}
              >
                {isBeepEnabled ? "ON" : "OFF"}
              </button>
            </div>

            <div className={styles["activity-row"]}>
              <span>Response mode</span>
              <button
                type="button"
                onClick={() => dispatch(uiAction.toggleRealTimeResponse())}
                className={`${styles["mini-toggle"]} ${
                  isRealTimeResponse ? styles["mini-toggle-on"] : ""
                }`}
              >
                {isRealTimeResponse ? "Instant" : "Typed"}
              </button>
            </div>
          </div>
        )}

        <div
          className={styles["utility-row"]}
          data-tooltip="Themes"
        >
          <button
            type="button"
            className={styles["utility-btn"]}
            onClick={themesHandler}
            data-tooltip="Themes"
          >
            <span className={styles["utility-left"]}>
              <PaletteIcon size={18} className={styles["palette-icon"]} />
              {isSidebarLong && <span>Themes</span>}
            </span>
            {isSidebarLong && (
              <span className={styles["theme-preview-chip"]}>
                <span
                  className={styles["theme-dot"]}
                  style={{
                    background: `linear-gradient(135deg, ${
                      activeTheme?.primary || "#818cf8"
                    }, ${activeTheme?.tertiary || "#38bdf8"})`,
                  }}
                />
                <span>{activeTheme?.name || "Theme"}</span>
              </span>
            )}
          </button>

          {isSidebarLong && (
            <button
              type="button"
              className={styles["mode-cycle-btn"]}
              onClick={cycleThemeMode}
              title={`Theme mode: ${themeMode} (tap to switch)`}
              aria-label={`Cycle theme mode (${themeMode})`}
            >
              <ModeIcon size={14} />
            </button>
          )}
        </div>

        <button
          type="button"
          className={styles["utility-btn"]}
          onClick={mcpHandler}
          data-tooltip="MCP Servers"
        >
          <span className={styles["utility-left"]}>
            <PlugIcon size={18} className={styles["mcp-icon"]} />
            {isSidebarLong && <span>MCP Servers</span>}
          </span>
          {isSidebarLong && (
            <span className={styles["mcp-count-chip"]}>
              {mcpServerCount} · {mcpToolCount}
            </span>
          )}
        </button>

        <button
          type="button"
          className={styles["utility-btn"]}
          onClick={settingsHandler}
          data-tooltip="Settings"
        >
          <span className={styles["utility-left"]}>
            <SettingsIcon size={18} className={styles["gear-icon"]} />
            {isSidebarLong && <span>Settings</span>}
          </span>
        </button>

        {isSidebarLong && (
          <div
            className={styles["creator-signature-wrap"]}
            onClick={() => {
              setCreatorSpark(true);
              setTimeout(() => setCreatorSpark(false), 600);
            }}
            role="button"
            tabIndex={0}
            aria-label="Sushil Kumar Das"
          >
            <div
              className={`${styles["creator-signature"]} ${
                creatorSpark ? styles["creator-signature-glow"] : ""
              }`}
            >
              <p>Sushil Kumar Das</p>
              <div className={styles["signature-line-row"]} aria-hidden="true">
                <span className={styles["signature-underline"]} />
                <span className={styles["signature-dot"]} />
              </div>
            </div>
          </div>
        )}

        {/* Location hidden from UI so creator signature sits cleanly at bottom
        <div className={styles["location"]} onClick={updateLocationHandler}>
          <div className={styles["dot"]}>
            <span className={styles["live-pulse"]} />
          </div>
          <p className={styles["location-text"]}>
            {location || "Locating..."}
          </p>
        </div>
        */}
      </div>
    </aside>
  );
};

export default Sidebar;
