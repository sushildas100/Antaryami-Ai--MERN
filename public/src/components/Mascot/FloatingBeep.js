import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { chatAction } from "../../store/chat";
import { uiAction } from "../../store/ui-gemini";
import { getThemeById } from "../../theme/antigemThemes";
import { BeepSim } from "./beepSim";
import { drawPetFrame } from "./petDraw";
import {
  getPetDisplayName,
  getPetLook,
  getPetMeta,
  getPetSpecialLabel,
} from "./petKinds";
import styles from "./FloatingBeep.module.css";

const HIT_SIZE = 74;

const stripHtml = (raw = "") =>
  raw
    .replace(/<[^>]+>/g, " ")
    .replace(/```[\s\S]*?```/g, " [code] ")
    .replace(/\s+/g, " ")
    .trim();

const FloatingBeep = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const isBeepEnabled = useSelector((state) => state.ui.isBeepEnabled);
  const petSessionHidden = useSelector((state) => state.ui.petSessionHidden);
  const petSettings = useSelector((state) => state.ui.petSettings);
  const isDark = useSelector((state) => state.ui.isDark);
  const lightThemeId = useSelector((state) => state.ui.lightThemeId);
  const darkThemeId = useSelector((state) => state.ui.darkThemeId);

  const chats = useSelector((state) => state.chat.chats);
  const recentChat = useSelector((state) => state.chat.recentChat);
  const chatHistoryId = useSelector((state) => state.chat.chatHistoryId);
  const suggestPrompt = useSelector((state) => state.chat.suggestPrompt);

  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const lastChat = chats[chats.length - 1];
  const agentWorking = chats.some((c) => c?.isLoader === "yes");
  const lastFailed = Boolean(
    lastChat?.gemini &&
      (lastChat.gemini.includes("Rate Limit Exceeded") ||
        lastChat.gemini.includes("Oops! Something went wrong"))
  );

  const activeChatMeta = recentChat.find((c) => c._id === chatHistoryId);
  const activeTheme = getThemeById(isDark ? darkThemeId : lightThemeId, isDark);

  const petKind = petSettings?.kind || "beep";
  const petMeta = getPetMeta(petKind);
  const petLook = getPetLook(petSettings, petKind);
  const activePack =
    petKind === "pack"
      ? (petSettings?.picturePets || []).find((p) => p.id === petSettings?.packId)
      : null;
  const activePackLook = activePack
    ? petSettings?.packLooks?.[activePack.id] || {}
    : {};
  const petDisplayName = getPetDisplayName(petSettings, petKind);
  const specialEmoji =
    petKind === "pack" ? activePack?.emoji || "✨" : petMeta.specialEmoji;
  const specialLabel = getPetSpecialLabel(petSettings, petKind);
  const treatEmoji =
    petKind === "pack" ? activePack?.treatEmoji || "🍪" : petMeta.treatEmoji;

  const overlayRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const hitboxRef = useRef(null);
  const bubbleRef = useRef(null);
  const menuRef = useRef(null);
  const simRef = useRef(null);
  const petConfigRef = useRef({
    petSettings,
    petLook,
    activePack,
    activePackLook,
  });
  petConfigRef.current = { petSettings, petLook, activePack, activePackLook };
  const firstMountRef = useRef(true);

  const [uiState, setUiState] = useState({
    speechVisible: false,
    speechText: "",
    menuOpen: false,
    agentWorking: false,
  });

  const [copiedReply, setCopiedReply] = useState(false);

  const gestureRef = useRef({
    active: false,
    pointerId: null,
    dragging: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    longPressTimer: null,
    longPressed: false,
    lastTapAt: 0,
    tapTimer: null,
    samples: [],
  });

  const visible = isBeepEnabled && !petSessionHidden && !(petSettings?.hideWithKeyboard && keyboardOpen);

  useEffect(() => {
    const checkKeyboard = () => {
      const vv = window.visualViewport;
      const focusedInput =
        document.activeElement &&
        (document.activeElement.tagName === "TEXTAREA" ||
          document.activeElement.tagName === "INPUT");
      const shrunk = vv ? vv.height < window.innerHeight * 0.76 : false;
      setKeyboardOpen(Boolean(focusedInput && (window.innerWidth <= 960 || shrunk)));
    };
    window.addEventListener("focusin", checkKeyboard);
    window.addEventListener("focusout", checkKeyboard);
    window.visualViewport?.addEventListener("resize", checkKeyboard);
    return () => {
      window.removeEventListener("focusin", checkKeyboard);
      window.removeEventListener("focusout", checkKeyboard);
      window.visualViewport?.removeEventListener("resize", checkKeyboard);
    };
  }, []);

  useEffect(() => {
    if (!visible) return;

    const cfg0 = petConfigRef.current;
    const baseD = window.innerWidth <= 680 ? 0.94 : 1.08;
    const sim = new BeepSim(baseD * (cfg0.petSettings?.size || 1));
    sim.setPetConfig({
      kind: cfg0.petSettings?.kind || "beep",
      palette: cfg0.petLook?.palette || 0,
      option: cfg0.petLook?.option ?? 0,
      nickname: cfg0.petLook?.nickname || "",
      pack: cfg0.activePack,
      tuning: cfg0.petSettings,
    });
    simRef.current = sim;

    sim.onUiChange = () => {
      setUiState({
        speechVisible: sim.speechVisible,
        speechText: sim.speechText,
        menuOpen: sim.menuOpen,
        agentWorking: sim.agentWorking,
      });
    };

    const visRef = { left: 0, top: 0, w: window.innerWidth, h: window.innerHeight };

    const syncStageTransform = () => {
      const overlay = overlayRef.current;
      const stage = stageRef.current;
      if (!overlay || !stage) return;

      const ovRect = overlay.getBoundingClientRect();
      const vv = window.visualViewport;
      const visLeft = vv ? Math.max(0, vv.offsetLeft - ovRect.left) : 0;
      const visTop = vv ? Math.max(0, vv.offsetTop - ovRect.top) : 0;
      const visW = Math.max(200, Math.round(vv ? vv.width : (ovRect.width || window.innerWidth)));
      const visH = Math.max(200, Math.round(vv ? vv.height : (ovRect.height || window.innerHeight)));

      visRef.left = visLeft;
      visRef.top = visTop;
      visRef.w = visW;
      visRef.h = visH;

      stage.style.transform = `translate3d(${Math.round(visLeft)}px, ${Math.round(visTop)}px, 0)`;
      stage.style.width = `${visW}px`;
      stage.style.height = `${visH}px`;

      sim.d = (visW <= 680 ? 0.94 : 1.08) * (petConfigRef.current.petSettings?.size || 1);
      sim.boundsW = visW;
      sim.boundsH = visH;
    };

    const syncCanvasSize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const w = Math.max(200, Math.round(window.innerWidth));
      const h = Math.max(200, Math.round(window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }
      syncStageTransform();
    };

    syncCanvasSize();
    window.addEventListener("resize", syncCanvasSize);
    window.addEventListener("scroll", syncStageTransform, { passive: true });
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener("resize", syncStageTransform);
      vv.addEventListener("scroll", syncStageTransform);
    }

    const onGlobalPointerMove = (e) => {
      const ov = overlayRef.current;
      const offX = (ov ? ov.getBoundingClientRect().left : 0) + visRef.left;
      const offY = (ov ? ov.getBoundingClientRect().top : 0) + visRef.top;
      sim.setPointerTarget(e.clientX - offX, e.clientY - offY);
    };
    const onGlobalInput = (e) => {
      if (e.target && e.target.name === "prompt") {
        sim.onUserTyping();
      }
    };
    const onBeepAction = (e) => {
      const action = e?.detail?.action;
      const message = e?.detail?.message;
      if (action) sim.remote(action);
      if (message) sim.say(String(message), 3.2);
    };

    window.addEventListener("pointermove", onGlobalPointerMove, { passive: true });
    window.addEventListener("input", onGlobalInput, true);
    window.addEventListener("antaryami:beep-action", onBeepAction);

    let rafId = 0;
    let lastTime = performance.now();
    let lastDrawAt = 0;
    let hideTimeout = null;

    const positionPopup = (el, wGuess, hGuess) => {
      if (!el || sim.x < 0) return;
      const pad = 10;
      const bw = sim.boundsW || window.innerWidth;
      const bh = sim.boundsH || window.innerHeight;
      const px = Math.max(pad, Math.min(bw - wGuess - pad, sim.x - wGuess / 2));
      let py = sim.y - sim.r * 1.85 - hGuess;
      if (py < pad) py = Math.min(bh - hGuess - pad, sim.y + sim.r * 1.45);
      el.style.transform = `translate3d(${Math.round(px)}px, ${Math.round(py)}px, 0)`;
    };

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      syncStageTransform();
      const { petSettings: ps, petLook: pl, activePack: ap, activePackLook: apl } =
        petConfigRef.current;
      sim.setPetConfig({
        kind: ps?.kind || "beep",
        palette: pl?.palette || 0,
        option: pl?.option ?? 0,
        nickname: pl?.nickname || "",
        pack: ap,
        tuning: ps,
      });

      const moving = sim.held || Math.hypot(sim.vx, sim.vy) > 5;
      const targetFps = moving ? ps?.moveFps || 0 : ps?.idleFps || 30;
      const minInterval = targetFps > 0 ? 1000 / targetFps : 0;

      sim.step(dt);

      if (sim.hideRequested && !hideTimeout) {
        hideTimeout = setTimeout(() => {
          dispatch(uiAction.setPetSessionHidden(true));
        }, 1050);
      }

      if (now - lastDrawAt >= minInterval || moving || sim.blinkT >= 0) {
        lastDrawAt = now;
        const canvas = canvasRef.current;
        const ctx = canvas ? canvas.getContext("2d") : null;
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawPetFrame(ctx, sim, {
            kind: ps?.kind || "beep",
            palette: pl?.palette || 0,
            option: pl?.option ?? 0,
            opacity: ps?.opacity ?? 1,
            pack: ap,
            packLook: apl,
          });
        }
      }

      const scaledHit = Math.round(HIT_SIZE * (ps?.size || 1));
      if (hitboxRef.current && sim.x >= 0) {
        const hx = Math.round(sim.x - scaledHit / 2);
        const hy = Math.round(sim.y + sim.hop - scaledHit / 2);
        hitboxRef.current.style.width = `${scaledHit}px`;
        hitboxRef.current.style.height = `${scaledHit}px`;
        hitboxRef.current.style.transform = `translate3d(${hx}px, ${hy}px, 0)`;
      }

      if (bubbleRef.current) {
        const rect = bubbleRef.current.getBoundingClientRect();
        positionPopup(bubbleRef.current, rect.width || 180, rect.height || 34);
      }
      if (menuRef.current) {
        const rect = menuRef.current.getBoundingClientRect();
        positionPopup(menuRef.current, rect.width || 276, rect.height || 236);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (hideTimeout) clearTimeout(hideTimeout);
      window.removeEventListener("resize", syncCanvasSize);
      window.removeEventListener("scroll", syncStageTransform);
      if (vv) {
        vv.removeEventListener("resize", syncStageTransform);
        vv.removeEventListener("scroll", syncStageTransform);
      }
      window.removeEventListener("pointermove", onGlobalPointerMove);
      window.removeEventListener("input", onGlobalInput, true);
      window.removeEventListener("antaryami:beep-action", onBeepAction);
      simRef.current = null;
    };
  }, [visible, dispatch]);

  useEffect(() => {
    if (simRef.current) {
      simRef.current.setAgentWorking(agentWorking, lastFailed);
    }
  }, [agentWorking, lastFailed]);

  useEffect(() => {
    if (simRef.current && suggestPrompt && suggestPrompt.length > 0) {
      simRef.current.onPromptPicked();
    }
  }, [suggestPrompt]);

  useEffect(() => {
    if (firstMountRef.current) {
      firstMountRef.current = false;
      return;
    }
    if (simRef.current) {
      simRef.current.onThemeChanged();
    }
  }, [isDark, darkThemeId, lightThemeId]);

  if (!visible) return null;

  const clearTimers = () => {
    const g = gestureRef.current;
    if (g.longPressTimer) {
      clearTimeout(g.longPressTimer);
      g.longPressTimer = null;
    }
    if (g.tapTimer) {
      clearTimeout(g.tapTimer);
      g.tapTimer = null;
    }
  };

  const onPointerDown = (e) => {
    if (e.button === 2) return;
    const sim = simRef.current;
    if (!sim) return;

    const g = gestureRef.current;
    clearTimers();

    g.active = true;
    g.pointerId = e.pointerId;
    g.dragging = false;
    g.longPressed = false;
    g.startX = e.clientX;
    g.startY = e.clientY;
    g.lastX = e.clientX;
    g.lastY = e.clientY;
    g.samples = [{ x: e.clientX, y: e.clientY, t: performance.now() }];

    e.currentTarget.setPointerCapture(e.pointerId);
    sim.onPress();

    g.longPressTimer = setTimeout(() => {
      if (g.active && !g.dragging) {
        g.longPressed = true;
        sim.onLongPress();
      }
    }, 450);
  };

  const onPointerMove = (e) => {
    const g = gestureRef.current;
    const sim = simRef.current;
    if (!g.active || g.pointerId !== e.pointerId || !sim) return;

    const dxTotal = e.clientX - g.startX;
    const dyTotal = e.clientY - g.startY;
    if (!g.dragging && Math.hypot(dxTotal, dyTotal) > 8) {
      g.dragging = true;
      if (g.longPressTimer) {
        clearTimeout(g.longPressTimer);
        g.longPressTimer = null;
      }
      sim.onDragStart();
    }

    if (g.dragging) {
      const dx = e.clientX - g.lastX;
      const dy = e.clientY - g.lastY;
      sim.onDrag(dx, dy);
      const now = performance.now();
      g.samples.push({ x: e.clientX, y: e.clientY, t: now });
      if (g.samples.length > 8) g.samples.shift();
    }

    g.lastX = e.clientX;
    g.lastY = e.clientY;
  };

  const finishGesture = (e, cancelled = false) => {
    const g = gestureRef.current;
    const sim = simRef.current;
    if (!g.active || g.pointerId !== e.pointerId) return;

    if (g.longPressTimer) {
      clearTimeout(g.longPressTimer);
      g.longPressTimer = null;
    }

    const wasDragging = g.dragging;
    const wasLongPressed = g.longPressed;
    g.active = false;
    g.pointerId = null;
    g.dragging = false;

    if (!sim) return;

    if (wasDragging) {
      if (cancelled || g.samples.length < 2) {
        sim.onDragEnd(0, 0);
        return;
      }
      const now = performance.now();
      const recent = g.samples.filter((s) => now - s.t <= 120);
      const first = recent[0] || g.samples[0];
      const last = g.samples[g.samples.length - 1];
      const dt = Math.max(0.016, (last.t - first.t) / 1000);
      const vx = (last.x - first.x) / dt;
      const vy = (last.y - first.y) / dt;
      sim.onDragEnd(vx, vy);
      return;
    }

    if (cancelled || wasLongPressed) return;

    const now = performance.now();
    if (now - g.lastTapAt < 260) {
      if (g.tapTimer) {
        clearTimeout(g.tapTimer);
        g.tapTimer = null;
      }
      g.lastTapAt = 0;
      sim.onDoubleTap();
    } else {
      g.lastTapAt = now;
      g.tapTimer = setTimeout(() => {
        g.tapTimer = null;
        sim.onTap();
      }, 210);
    }
  };

  const onContextMenu = (e) => {
    e.preventDefault();
    if (simRef.current) {
      simRef.current.onLongPress();
    }
  };

  const closeMenu = () => {
    if (simRef.current) {
      simRef.current.menuOpen = false;
      simRef.current.notifyUi();
    }
  };

  const handleCopyLastReply = () => {
    if (!lastChat?.gemini) return;
    simRef.current?.keepMenuOpen(8);
    navigator.clipboard
      .writeText(stripHtml(lastChat.gemini))
      .then(() => {
        setCopiedReply(true);
        setTimeout(() => setCopiedReply(false), 1800);
      })
      .catch(() => {});
  };

  const handleNewChat = () => {
    closeMenu();
    dispatch(chatAction.replaceChat({ chats: [] }));
    dispatch(chatAction.newChatHandler());
    dispatch(chatAction.chatHistoryIdHandler({ chatHistoryId: "" }));
    navigate("/");
  };

  const statusDotClass = agentWorking
    ? styles["dot-working"]
    : lastFailed
    ? styles["dot-failed"]
    : styles["dot-ready"];

  const statusText = agentWorking
    ? "Working on your prompt…"
    : lastFailed
    ? "Last request hit an error"
    : chats.length > 0
    ? `${chats.length} ${chats.length === 1 ? "turn" : "turns"} · Ready`
    : `Ready · ${activeTheme.name}`;

  const previewText = agentWorking
    ? lastChat?.user || "Generating response…"
    : lastChat?.gemini
    ? stripHtml(lastChat.gemini)
    : "Tap me to chat, drag to fling, or pick a quick action below.";

  return (
    <div
      ref={overlayRef}
      className={styles["beep-overlay"]}
      aria-label="Beep interactive companion"
    >
      <div ref={stageRef} className={styles["beep-stage"]}>
        <canvas ref={canvasRef} className={styles["beep-canvas"]} />

      <div
        ref={hitboxRef}
        className={styles["beep-hitbox"]}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => finishGesture(e, false)}
        onPointerCancel={(e) => finishGesture(e, true)}
        onContextMenu={onContextMenu}
        role="button"
        tabIndex={0}
        aria-label={`${petDisplayName} — tap, double-tap, drag, or right-click / long-press for menu`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            simRef.current?.onTap();
          }
        }}
      />

      {uiState.speechVisible && (
        <div ref={bubbleRef} className={styles["speech-bubble"]}>
          <span>{uiState.speechText}</span>
        </div>
      )}

      {uiState.menuOpen && (
        <div
          ref={menuRef}
          className={styles["pet-dock"]}
          onPointerDown={(e) => {
            e.stopPropagation();
            simRef.current?.keepMenuOpen(10);
          }}
        >
          {/* Antigem Glance Card (PetGlance.kt) */}
          <div className={styles["glance-card"]}>
            <div className={styles["glance-top"]}>
              <span className={styles["glance-title"]}>
                {activeChatMeta?.title ||
                  (chats.length > 0 ? "Active Conversation" : "New Conversation")}
              </span>
              <span className={styles["glance-agent"]}>Antaryami 2.0</span>
            </div>

            <div className={styles["glance-status"]}>
              <span className={`${styles["status-dot"]} ${statusDotClass}`} />
              <span>{statusText}</span>
            </div>

            <p className={styles["glance-preview"]}>{previewText}</p>

            <div className={styles["glance-divider"]} />

            <div className={styles["glance-actions"]}>
              {chats.length > 0 && (
                <button
                  type="button"
                  className={styles["glance-pill"]}
                  onClick={handleNewChat}
                >
                  💬 New Chat
                </button>
              )}
              {lastChat?.gemini && (
                <button
                  type="button"
                  className={styles["glance-pill"]}
                  onClick={handleCopyLastReply}
                >
                  {copiedReply ? "✅ Copied" : "📋 Copy"}
                </button>
              )}
              <button
                type="button"
                className={styles["glance-pill"]}
                onClick={() => {
                  closeMenu();
                  dispatch(uiAction.toggleThemeGallery());
                }}
              >
                🎨 Themes
              </button>
              <button
                type="button"
                className={styles["glance-pill"]}
                onClick={() => {
                  simRef.current?.keepMenuOpen(8);
                  simRef.current?.toggleThinking();
                }}
              >
                {uiState.agentWorking ? "⏹ Done" : "🤔 Think"}
              </button>
            </div>
          </div>

          {/* Antigem 2x3 Fun Menu */}
          <div className={styles["pet-menu"]}>
            <div className={styles["menu-row"]}>
              <button
                type="button"
                className={styles["menu-chip"]}
                onClick={() => simRef.current?.dance()}
              >
                <span className={styles["chip-emoji"]}>💃</span>
                <span className={styles["chip-label"]}>Dance</span>
              </button>
              <button
                type="button"
                className={styles["menu-chip"]}
                onClick={() => simRef.current?.special()}
              >
                <span className={styles["chip-emoji"]}>{specialEmoji}</span>
                <span className={styles["chip-label"]}>{specialLabel}</span>
              </button>
              <button
                type="button"
                className={styles["menu-chip"]}
                onClick={() => simRef.current?.treat()}
              >
                <span className={styles["chip-emoji"]}>{treatEmoji}</span>
                <span className={styles["chip-label"]}>Treat</span>
              </button>
            </div>
            <div className={styles["menu-row"]}>
              <button
                type="button"
                className={styles["menu-chip"]}
                onClick={() => simRef.current?.nap()}
              >
                <span className={styles["chip-emoji"]}>😴</span>
                <span className={styles["chip-label"]}>Nap</span>
              </button>
              <button
                type="button"
                className={styles["menu-chip"]}
                onClick={() => {
                  closeMenu();
                  dispatch(uiAction.setPetsModalOpen(true));
                }}
              >
                <span className={styles["chip-emoji"]}>🐾</span>
                <span className={styles["chip-label"]}>Pets</span>
              </button>
              <button
                type="button"
                className={styles["menu-chip"]}
                onClick={() => simRef.current?.hide()}
              >
                <span className={styles["chip-emoji"]}>👋</span>
                <span className={styles["chip-label"]}>Hide</span>
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};

export default FloatingBeep;
