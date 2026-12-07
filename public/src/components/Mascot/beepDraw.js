import {
  BEEP_PALETTES,
  FX_BOLT,
  FX_PIXEL,
  Mood,
  P_FX,
  P_HEART,
  P_Z,
  Trick,
} from "./beepSim";

const PI = Math.PI;
const DEG = PI / 180;
const SIDES = [-1, 1];
const HEART_COLOR = "#FF5C8A";
const Z_COLOR = "#A9B4FF";
const BOLT_COLOR = "#FFD84D";

function hexToRgba(hex, alpha) {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function roundRectPath(ctx, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawOval(ctx, x, y, w, h, fill, stroke, lineWidth) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

function drawHeartPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(0, 0.9);
  ctx.bezierCurveTo(-0.5, 0.5, -1, 0.15, -1, -0.3);
  ctx.bezierCurveTo(-1, -0.75, -0.45, -1, 0, -0.55);
  ctx.bezierCurveTo(0.45, -1, 1, -0.75, 1, -0.3);
  ctx.bezierCurveTo(1, 0.15, 0.5, 0.5, 0, 0.9);
  ctx.closePath();
}

function drawSparklePath(ctx) {
  ctx.beginPath();
  ctx.moveTo(0, -1);
  ctx.quadraticCurveTo(0.12, -0.12, 1, 0);
  ctx.quadraticCurveTo(0.12, 0.12, 0, 1);
  ctx.quadraticCurveTo(-0.12, 0.12, -1, 0);
  ctx.quadraticCurveTo(-0.12, -0.12, 0, -1);
  ctx.closePath();
}

function drawBoltPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(0.15, -1);
  ctx.lineTo(-0.45, 0.1);
  ctx.lineTo(-0.02, 0.1);
  ctx.lineTo(-0.2, 1);
  ctx.lineTo(0.5, -0.2);
  ctx.lineTo(0.06, -0.2);
  ctx.lineTo(0.3, -1);
  ctx.closePath();
}

function drawZPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(-0.55, -0.55);
  ctx.lineTo(0.55, -0.55);
  ctx.lineTo(-0.55, 0.55);
  ctx.lineTo(0.55, 0.55);
}

function armAngle(s, mood, side) {
  const t = s.animT;
  let ang = 28 + Math.sin(t * 2.1 + side) * 4;
  if (s.held) {
    ang = -55 + Math.sin(t * 16 + side * PI) * 14;
  } else if (s.trick === Trick.DANCE) {
    ang = -60 + Math.sin(t * 9 + side * PI) * 45;
  } else if (mood === Mood.ANGRY) {
    ang = 60;
  } else if (mood === Mood.HAPPY || mood === Mood.LOVE) {
    ang = -20 + Math.sin(t * 10 + side * PI) * 10;
  }
  if (side === 1 && s.wave > 0) {
    ang += (-125 + Math.sin(t * 15) * 22 - ang) * s.wave;
  }
  return ang;
}

function drawFeet(ctx, s, r, d, fill, ink) {
  const t = s.animT;
  const dx = 0.42;
  const y = 0.86;
  const w = 0.4;
  const h = 0.26;
  for (let side = 0; side < 2; side++) {
    const sgn = side === 0 ? -1 : 1;
    const lift =
      s.trick === Trick.WANDER
        ? Math.max(0, Math.sin(t * 11 + side * PI)) * 0.14 * r
        : 0;
    const dangle = s.held ? 0.12 * r : 0;
    const swing =
      s.legs.v + (s.held ? Math.sin(t * 9 + side * PI) * 6 : 0);

    ctx.save();
    ctx.translate(sgn * dx * r, y * r + dangle - lift);
    ctx.translate(0, -0.35 * r);
    ctx.rotate(swing * DEG);
    ctx.translate(0, 0.35 * r);
    drawOval(ctx, (-w / 2) * r, -0.12 * r, w * r, h * r, fill, ink, 1.3 * d);
    ctx.restore();
  }
}

function drawArms(ctx, s, r, d, mood, fill, ink) {
  const ax = 0.98;
  const ay = 0.18;
  const len = 0.42;
  const thick = 0.22;
  for (let side = 0; side < 2; side++) {
    const sgn = side === 0 ? -1 : 1;
    const ang = armAngle(s, mood, side);
    ctx.save();
    ctx.translate(sgn * ax * r, ay * r);
    ctx.scale(sgn, 1);
    ctx.rotate(ang * DEG);
    drawOval(ctx, -0.06 * r, (-thick / 2) * r, len * r, thick * r, fill, ink, 1.3 * d);
    ctx.restore();
  }
}

function drawAntenna(ctx, s, r, d, mood, pal, t) {
  ctx.save();
  ctx.translate(0, -0.86 * r);
  ctx.rotate(s.antenna.v * 0.8 * DEG);

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -0.4 * r);
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 0.08 * r;
  ctx.lineCap = "round";
  ctx.stroke();

  const on =
    mood === Mood.THINKING
      ? Math.sin(t * 9) > 0
      : mood === Mood.SLEEP
      ? false
      : true;

  if (on) {
    ctx.beginPath();
    ctx.arc(0, -0.46 * r, 0.22 * r, 0, PI * 2);
    ctx.fillStyle = hexToRgba(pal.led, 0.3);
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(0, -0.46 * r, 0.11 * r, 0, PI * 2);
  ctx.fillStyle = on ? pal.led : hexToRgba(pal.led, 0.35);
  ctx.fill();
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 1.3 * d;
  ctx.stroke();

  // Scan: signal rings leaving the antenna
  if (s.trick === Trick.SPECIAL && s.trickT < 1.5) {
    for (let k = 0; k < 3; k++) {
      const raw = s.trickT * 1.6 + k / 3;
      const ph = raw - Math.floor(raw);
      const rr = (0.25 + ph * 0.85) * r;
      ctx.beginPath();
      ctx.arc(0, -0.46 * r, rr, 210 * DEG, 330 * DEG);
      ctx.strokeStyle = hexToRgba(pal.glow, 0.25 * (1 - ph));
      ctx.lineWidth = 6 * d;
      ctx.lineCap = "round";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, -0.46 * r, rr, 210 * DEG, 330 * DEG);
      ctx.strokeStyle = hexToRgba(pal.glow, 1 - ph);
      ctx.lineWidth = 2.4 * d;
      ctx.lineCap = "round";
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawScreenFace(ctx, s, r, d, mood, pal, t) {
  const g = mood === Mood.SLEEP ? hexToRgba(pal.glow, 0.45) : pal.glow;
  const ex = 0.3 * r;
  const ey = -0.16 * r;
  const lx = s.lookX * 0.09 * r;
  const ly = s.lookY * 0.06 * r;
  const scanning = s.trick === Trick.SPECIAL && s.trickT < 1.55;
  const glowStrokeW = 0.09 * 24 * d;
  const glowThinW = 0.06 * 24 * d;

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (scanning) {
    const sy =
      -0.5 * r + (0.5 - 0.5 * Math.cos(s.trickT * 4.2)) * 0.8 * r;
    ctx.beginPath();
    ctx.moveTo(-0.66 * r, sy);
    ctx.lineTo(0.66 * r, sy);
    ctx.strokeStyle = hexToRgba(pal.glow, 0.25);
    ctx.lineWidth = 0.18 * r;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-0.66 * r, sy);
    ctx.lineTo(0.66 * r, sy);
    ctx.strokeStyle = g;
    ctx.lineWidth = 0.04 * r;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-0.42 * r, ey);
    ctx.lineTo(0.42 * r, ey);
    ctx.strokeStyle = g;
    ctx.lineWidth = 0.1 * r;
    ctx.stroke();
    return;
  }

  if (s.trick === Trick.SPECIAL) {
    ctx.beginPath();
    ctx.moveTo(-0.3 * r, -0.1 * r);
    ctx.lineTo(-0.08 * r, 0.12 * r);
    ctx.lineTo(0.32 * r, -0.3 * r);
    ctx.strokeStyle = g;
    ctx.lineWidth = glowStrokeW;
    ctx.stroke();
    return;
  }

  if (mood === Mood.HAPPY) {
    for (const sgn of SIDES) {
      ctx.beginPath();
      ctx.moveTo(sgn * ex - 0.13 * r, ey + 0.06 * r);
      ctx.lineTo(sgn * ex, ey - 0.08 * r);
      ctx.lineTo(sgn * ex + 0.13 * r, ey + 0.06 * r);
      ctx.strokeStyle = g;
      ctx.lineWidth = 0.09 * r;
      ctx.stroke();
    }
  } else if (mood === Mood.LOVE) {
    for (const sgn of SIDES) {
      const hs = 0.16 * r * (1 + 0.12 * Math.sin(t * 10));
      ctx.save();
      ctx.translate(sgn * ex, ey);
      ctx.scale(hs, hs);
      drawHeartPath(ctx);
      ctx.fillStyle = HEART_COLOR;
      ctx.fill();
      ctx.restore();
    }
  } else if (mood === Mood.DIZZY) {
    for (const sgn of SIDES) {
      const cx = sgn * ex;
      ctx.strokeStyle = g;
      ctx.lineWidth = 0.08 * r;
      ctx.beginPath();
      ctx.moveTo(cx - 0.11 * r, ey - 0.11 * r);
      ctx.lineTo(cx + 0.11 * r, ey + 0.11 * r);
      ctx.moveTo(cx + 0.11 * r, ey - 0.11 * r);
      ctx.lineTo(cx - 0.11 * r, ey + 0.11 * r);
      ctx.stroke();
    }
  } else if (mood === Mood.SLEEP) {
    for (const sgn of SIDES) {
      ctx.beginPath();
      ctx.moveTo(sgn * ex - 0.12 * r, ey);
      ctx.lineTo(sgn * ex + 0.12 * r, ey);
      ctx.strokeStyle = g;
      ctx.lineWidth = 0.08 * r;
      ctx.stroke();
    }
  } else if (mood === Mood.SURPRISED) {
    for (const sgn of SIDES) {
      ctx.beginPath();
      ctx.arc(sgn * ex + lx, ey + ly, 0.13 * r, 0, PI * 2);
      ctx.strokeStyle = g;
      ctx.lineWidth = glowThinW;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(sgn * ex + lx, ey + ly, 0.04 * r, 0, PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
    }
  } else if (mood === Mood.ANGRY) {
    for (const sgn of SIDES) {
      ctx.save();
      ctx.translate(sgn * ex, ey);
      ctx.rotate(-sgn * 20 * DEG);
      roundRectPath(ctx, -0.15 * r, -0.05 * r, 0.3 * r, 0.12 * r, 0.05 * r);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
    }
  } else {
    const open = Math.max(0.12, (1 - s.blink) * (1 - s.yawn * 0.6));
    const h = 0.3 * r * open;
    for (const sgn of SIDES) {
      roundRectPath(
        ctx,
        sgn * ex + lx - 0.13 * r,
        ey + ly - h / 2 - 0.04 * r,
        0.26 * r,
        h + 0.08 * r,
        0.08 * r
      );
      ctx.fillStyle = hexToRgba(pal.glow, 0.22);
      ctx.fill();

      roundRectPath(
        ctx,
        sgn * ex + lx - 0.08 * r,
        ey + ly - h / 2,
        0.16 * r,
        h,
        0.06 * r
      );
      ctx.fillStyle = g;
      ctx.fill();
    }
  }

  // Mouth row
  const my = 0.2 * r;
  const open = Math.max(s.yawn, s.mouthOpen);

  if (mood === Mood.THINKING) {
    roundRectPath(ctx, -0.38 * r, my - 0.05 * r, 0.76 * r, 0.1 * r, 0.05 * r);
    ctx.fillStyle = hexToRgba(pal.glow, 0.3);
    ctx.fill();

    const raw = t * 0.9;
    const p = raw - Math.floor(raw);
    roundRectPath(
      ctx,
      -0.38 * r + p * 0.52 * r,
      my - 0.05 * r,
      0.24 * r,
      0.1 * r,
      0.05 * r
    );
    ctx.fillStyle = g;
    ctx.fill();
  } else if (open > 0.05) {
    roundRectPath(
      ctx,
      -0.12 * r,
      my - 0.04 * r,
      0.24 * r,
      (0.06 + 0.18 * open) * r,
      0.06 * r
    );
    ctx.fillStyle = g;
    ctx.fill();
  } else if (mood === Mood.HAPPY || mood === Mood.LOVE) {
    ctx.beginPath();
    ctx.ellipse(0, my + 0.01 * r, 0.18 * r, 0.13 * r, 0, 0, PI);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
  } else if (mood === Mood.SURPRISED) {
    ctx.beginPath();
    ctx.arc(0, my + 0.02 * r, 0.07 * r, 0, PI * 2);
    ctx.strokeStyle = g;
    ctx.lineWidth = glowThinW;
    ctx.stroke();
  } else if (mood === Mood.DIZZY || mood === Mood.ANGRY) {
    ctx.beginPath();
    ctx.moveTo(-0.2 * r, my);
    for (let k = 1; k <= 4; k++) {
      ctx.lineTo(-0.2 * r + k * 0.1 * r, my + (k % 2 === 1 ? -0.05 : 0.05) * r);
    }
    ctx.strokeStyle = g;
    ctx.lineWidth = glowThinW;
    ctx.stroke();
  } else if (mood === Mood.SLEEP) {
    ctx.beginPath();
    ctx.arc(0, my, 0.04 * r, 0, PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(0, my - 0.03 * r, 0.16 * r, 0.11 * r, 0, 20 * DEG, 160 * DEG);
    ctx.strokeStyle = g;
    ctx.lineWidth = glowThinW;
    ctx.stroke();
  }

  if (mood === Mood.SLEEP) {
    ctx.save();
    ctx.translate(0.48 * r, -0.42 * r);
    ctx.scale(0.08 * r, 0.08 * r);
    drawZPath(ctx);
    ctx.strokeStyle = g;
    ctx.lineWidth = 0.32;
    ctx.stroke();
    ctx.restore();
  }
}

function drawTreat(ctx, ink) {
  roundRectPath(ctx, -0.5, -0.8, 1, 1.6, 0.2);
  ctx.fillStyle = "#5BD68A";
  ctx.fill();
  ctx.strokeStyle = "#1E5235";
  ctx.lineWidth = 0.16;
  ctx.stroke();

  ctx.fillStyle = "#2E7D4F";
  ctx.fillRect(-0.18, -0.98, 0.36, 0.2);

  ctx.save();
  ctx.scale(0.62, 0.62);
  drawBoltPath(ctx);
  ctx.fillStyle = "#FFF3A0";
  ctx.fill();
  ctx.restore();
}

export function drawBeepFrame(ctx, s, paletteIdx = 0) {
  const pal = BEEP_PALETTES[paletteIdx] || BEEP_PALETTES[0];
  const d = s.d;
  const r = s.r;
  const t = s.animT;
  const mood = s.mood();
  const sleeping = mood === Mood.SLEEP;
  const bobSpeed =
    mood === Mood.SLEEP ? 1.3 : mood === Mood.THINKING ? 3.2 : 2.1;

  const bob = s.held
    ? 0
    : Math.sin(t * bobSpeed) * (sleeping ? 1.5 : 3) * d;
  const breathe = Math.sin(t * bobSpeed + 1.1) * (sleeping ? 0.035 : 0.018);

  const cx = s.x;
  const cy = s.y + bob + s.hop;

  // Ground shadow
  const lift = Math.max(0, Math.min(1, -(bob + s.hop) / (40 * d)));
  const shadowW = r * 1.5 * (1 - 0.35 * lift);
  const shadowAlpha =
    0.18 * (1 - 0.5 * lift) * (s.held ? 0.4 : 1);
  drawOval(
    ctx,
    cx - shadowW / 2,
    s.y + r * 1.12,
    shadowW,
    r * 0.32,
    `rgba(0, 0, 0, ${shadowAlpha})`,
    null,
    0
  );

  const sq = Math.max(-0.35, Math.min(0.35, s.squash.v));
  const sx = (1 + sq) * (1 - breathe * 0.5);
  const sy = (1 - sq) * (1 + breathe);
  const rot = s.tilt.v + s.spin;

  ctx.save();
  ctx.translate(cx, cy);
  if (rot !== 0) ctx.rotate(rot * DEG);
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);

  // Character body
  drawFeet(ctx, s, r, d, pal.shell[2], pal.ink);
  drawArms(ctx, s, r, d, mood, pal.shell[1], pal.ink);
  drawAntenna(ctx, s, r, d, mood, pal, t);

  // Side bolts
  for (const sgn of SIDES) {
    ctx.beginPath();
    ctx.arc(sgn * 1.0 * r, -0.08 * r, 0.13 * r, 0, PI * 2);
    ctx.fillStyle = pal.shell[2];
    ctx.fill();
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.3 * d;
    ctx.stroke();
  }

  // Head shell
  const grad = ctx.createLinearGradient(0, -r, 0, r);
  grad.addColorStop(0, pal.shell[0]);
  grad.addColorStop(0.5, pal.shell[1]);
  grad.addColorStop(1, pal.shell[2]);

  roundRectPath(ctx, -0.98 * r, -0.86 * r, 1.96 * r, 1.66 * r, 0.4 * r);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.2 * d;
  ctx.lineJoin = "round";
  ctx.stroke();

  // Top shell highlight
  drawOval(
    ctx,
    -0.78 * r,
    -0.8 * r,
    0.34 * r,
    0.13 * r,
    "rgba(255, 255, 255, 0.55)",
    null,
    0
  );

  // Chest light
  ctx.beginPath();
  ctx.arc(0, 0.6 * r, 0.06 * r, 0, PI * 2);
  ctx.fillStyle =
    s.agentWorking && Math.sin(t * 8) > 0 ? pal.led : pal.shell[2];
  ctx.fill();

  // Screen bezel & face
  roundRectPath(ctx, -0.72 * r, -0.6 * r, 1.44 * r, 1.0 * r, 0.24 * r);
  ctx.fillStyle = pal.screen;
  ctx.fill();

  if (mood === Mood.ANGRY) {
    roundRectPath(ctx, -0.72 * r, -0.6 * r, 1.44 * r, 1.0 * r, 0.24 * r);
    ctx.fillStyle = "rgba(255, 59, 59, 0.3)";
    ctx.fill();
  }

  drawScreenFace(ctx, s, r, d, mood, pal, t);

  roundRectPath(ctx, -0.72 * r, -0.6 * r, 1.44 * r, 1.0 * r, 0.24 * r);
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 1.3 * d;
  ctx.stroke();

  // Glass glare
  ctx.beginPath();
  ctx.moveTo(-0.55 * r, 0.3 * r);
  ctx.lineTo(-0.2 * r, -0.5 * r);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.lineWidth = 0.12 * r;
  ctx.lineCap = "round";
  ctx.stroke();

  // Falling battery treat
  const ty = s.treatY(0.16 * r);
  if (ty !== null) {
    ctx.save();
    ctx.translate(0, ty);
    ctx.rotate(Math.sin(s.trickT * 9) * 12 * DEG);
    ctx.scale(0.32 * r, 0.32 * r);
    drawTreat(ctx, pal.ink);
    ctx.restore();
  }

  ctx.restore();

  // Status/waiting badge at top-right of Beep (PetArt.drawWaitingBadge)
  if (s.waitingBadge > 0) {
    const bx = cx + r * 0.85;
    const by = cy - r * 0.98;
    const rad = r * 0.34;
    ctx.beginPath();
    ctx.arc(bx, by, rad * 1.2, 0, PI * 2);
    ctx.fillStyle = "#1B1840";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(bx, by, rad, 0, PI * 2);
    ctx.fillStyle = "#F5A524";
    ctx.fill();

    const label = s.waitingBadge > 9 ? "9+" : String(s.waitingBadge);
    ctx.fillStyle = "#1B1840";
    ctx.font = `700 ${Math.round(rad * (s.waitingBadge > 9 ? 1.05 : 1.32))}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, bx, by + 0.5);
  }

  // Particles
  for (let i = 0; i < s.particles.length; i++) {
    const p = s.particles[i];
    if (p.life <= 0) continue;
    const k = p.life / p.max;
    const alpha = Math.min(1, k * 2.5);
    const grow =
      p.type === P_HEART
        ? 0.6 + 0.4 * Math.min(1, (1 - k) * 4)
        : p.type === P_Z
        ? 0.6 + 0.6 * (1 - k)
        : p.type === P_FX
        ? 0.55 + 0.45 * Math.min(1, (1 - k) * 5)
        : k;
    const sz = p.size * grow;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot * DEG);
    ctx.scale(sz, sz);

    if (p.type === P_HEART) {
      drawHeartPath(ctx);
      ctx.fillStyle = hexToRgba(HEART_COLOR, alpha);
      ctx.fill();
    } else if (p.type === P_Z) {
      drawZPath(ctx);
      ctx.strokeStyle = hexToRgba(Z_COLOR, alpha);
      ctx.lineWidth = 0.32;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
    } else if (p.type === P_FX) {
      if (p.variant === FX_BOLT) {
        drawBoltPath(ctx);
        ctx.fillStyle = hexToRgba(BOLT_COLOR, alpha);
        ctx.fill();
      } else if (p.variant === FX_PIXEL) {
        ctx.fillStyle = hexToRgba(pal.glow, alpha);
        ctx.fillRect(-0.6, -0.6, 1.2, 1.2);
      } else {
        drawSparklePath(ctx);
        ctx.fillStyle = hexToRgba(pal.glow, alpha);
        ctx.fill();
      }
    } else {
      drawSparklePath(ctx);
      ctx.fillStyle = hexToRgba(pal.glow, alpha);
      ctx.fill();
    }
    ctx.restore();
  }
}
