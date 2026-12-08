import React, { useEffect, useRef, useState } from "react";
import { BeepSim } from "./beepSim";
import { drawPetFrame } from "./petDraw";

const PetPreviewCanvas = ({
  kind = "gemmy",
  palette = 0,
  option = 0,
  nickname = "",
  pack = null,
  packLook = null,
  zoom = 1.0,
  width = 104,
  height = 96,
  live = true,
  interactive = true,
  showBubble = true,
  controllerRef = null,
  className = "",
}) => {
  const wrapRef = useRef(null);
  const imgRef = useRef(null);
  const offscreenRef = useRef(null);
  const simRef = useRef(null);
  const visibleRef = useRef(true);
  const cfgRef = useRef({ kind, palette, option, nickname, pack, packLook, zoom });
  cfgRef.current = { kind, palette, option, nickname, pack, packLook, zoom };

  const [bubble, setBubble] = useState("");
  const pressTimerRef = useRef(null);
  const longFiredRef = useRef(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const obs = new IntersectionObserver(
      (entries) => {
        visibleRef.current = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const sim = new BeepSim(0.76 * zoom);
    sim.greet = false;
    sim.boundsW = width;
    sim.boundsH = height;
    sim.x = width / 2;
    sim.y = height * 0.67;
    sim.prevX = sim.x;
    sim.prevY = sim.y;
    sim.setPetConfig({
      kind,
      palette,
      option,
      nickname,
      pack,
      tuning: {
        wander: false,
        sleepAfterS: 0,
        activity: 1,
        speech: showBubble,
        effects: true,
        haptics: false,
        agentReact: true,
      },
    });
    sim.onUiChange = () => {
      setBubble(sim.speechVisible ? sim.speechText : "");
    };
    simRef.current = sim;
    if (controllerRef) controllerRef.current = sim;

    if (!offscreenRef.current) {
      offscreenRef.current = document.createElement("canvas");
    }
    const offscreen = offscreenRef.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(width * dpr);
    const ph = Math.round(height * dpr);
    offscreen.width = pw;
    offscreen.height = ph;
    const ctx = offscreen.getContext("2d");

    let rafId = 0;
    let lastTime = performance.now();
    let lastPaint = 0;
    const paintIntervalMs = live ? 44 : 999999; // ~22 fps smooth compositing for visible previews

    const renderOnce = (dt) => {
      const cur = cfgRef.current;
      sim.d = 0.76 * (cur.zoom || 1);
      sim.setPetConfig({
        kind: cur.kind,
        palette: cur.palette,
        option: cur.option,
        nickname: cur.nickname,
        pack: cur.pack,
      });

      if (dt > 0) {
        sim.x = width / 2;
        sim.y = height * 0.67;
        sim.step(dt);
        sim.x = width / 2;
        sim.y = height * 0.67;
      }

      if (ctx && imgRef.current) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, pw, ph);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawPetFrame(ctx, sim, {
          kind: cur.kind,
          palette: cur.palette,
          option: cur.option,
          pack: cur.pack,
          packLook: cur.packLook,
          opacity: 1,
        });
        imgRef.current.src = offscreen.toDataURL("image/png");
      }
    };

    // Paint initial frame synchronously so cards never flash blank
    renderOnce(0.016);

    const frame = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (visibleRef.current && now - lastPaint >= paintIntervalMs) {
        lastPaint = now;
        renderOnce(dt);
      }

      if (live) {
        rafId = requestAnimationFrame(frame);
      }
    };

    if (live) {
      rafId = requestAnimationFrame(frame);
    }
    return () => {
      cancelAnimationFrame(rafId);
      if (controllerRef && controllerRef.current === sim) {
        controllerRef.current = null;
      }
      simRef.current = null;
    };
  }, [live, width, height, zoom, kind, palette, option, nickname, pack, packLook, showBubble, controllerRef]);

  const clearPress = () => {
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  };

  const onPointerDown = () => {
    if (!interactive || !simRef.current) return;
    longFiredRef.current = false;
    clearPress();
    pressTimerRef.current = setTimeout(() => {
      longFiredRef.current = true;
      simRef.current?.special();
    }, 380);
  };

  const onPointerUp = () => {
    if (!interactive || !simRef.current) return;
    clearPress();
    if (!longFiredRef.current) {
      simRef.current.onTap();
      simRef.current.sayName();
    }
  };

  return (
    <div
      ref={wrapRef}
      className={className}
      style={{
        position: "relative",
        width: `${width}px`,
        height: `${height}px`,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: interactive ? "pointer" : "default",
        userSelect: "none",
      }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerLeave={clearPress}
      onContextMenu={(e) => {
        if (!interactive) return;
        e.preventDefault();
        simRef.current?.special();
      }}
    >
      <img
        ref={imgRef}
        alt=""
        draggable={false}
        style={{
          width: `${width}px`,
          height: `${height}px`,
          pointerEvents: "none",
          display: "block",
        }}
      />
      {showBubble && bubble && (
        <div
          style={{
            position: "absolute",
            top: "4px",
            left: "50%",
            transform: "translateX(-50%)",
            background: "#ffffff",
            color: "#1b1840",
            border: "1.5px solid #2e2a6b",
            borderRadius: "10px",
            padding: "2px 8px",
            fontSize: "10.5px",
            fontWeight: 600,
            whiteSpace: "nowrap",
            boxShadow: "0 4px 12px rgba(0,0,0,0.22)",
            pointerEvents: "none",
            zIndex: 2,
          }}
        >
          {bubble}
        </div>
      )}
    </div>
  );
};

export default PetPreviewCanvas;
