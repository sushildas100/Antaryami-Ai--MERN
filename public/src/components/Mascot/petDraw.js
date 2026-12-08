import {
  BEEP_PALETTES,
  FX_BOLT,
  FX_BUBBLE,
  FX_FIRE,
  FX_GLINT,
  FX_NOTE,
  FX_PIXEL,
  FX_SMOKE,
  FX_SNOW,
  FX_WISP,
  FX_WOOD,
  Mood,
  P_FX,
  P_HEART,
  P_Z,
  Trick,
} from "./beepSim";
import { getPetMeta } from "./petKinds";

const PI = Math.PI;
const DEG = PI / 180;
const SIDES = [-1, 1];
const HEART_COLOR = "#FF5C8A";
const Z_COLOR = "#A9B4FF";
const BOLT_COLOR = "#FFD84D";

const imageCache = new Map();
function getLoadedImage(src) {
  if (!src) return null;
  let entry = imageCache.get(src);
  if (!entry) {
    const img = new Image();
    entry = { img, loaded: false };
    img.onload = () => {
      entry.loaded = true;
    };
    img.src = src;
    imageCache.set(src, entry);
  }
  return entry.loaded ? entry.img : null;
}

function hexToRgba(hex, alpha = 1) {
  if (!hex || typeof hex !== "string") return `rgba(128,128,128,${alpha})`;
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function makeVerticalGrad(ctx, r, stops) {
  const g = ctx.createLinearGradient(0, -r, 0, r);
  if (stops.length === 2) {
    g.addColorStop(0, stops[0]);
    g.addColorStop(1, stops[1]);
  } else {
    g.addColorStop(0, stops[0]);
    g.addColorStop(0.5, stops[1]);
    g.addColorStop(1, stops[2]);
  }
  return g;
}

function roundRectPath(ctx, x, y, w, h, radius) {
  const rad = Math.min(radius, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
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

function drawStarPath(ctx) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? 1 : 0.45;
    const ang = -PI / 2 + (i * PI) / 5;
    if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
  }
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

function drawFlamePath(ctx) {
  ctx.beginPath();
  ctx.moveTo(0.08, -1);
  ctx.bezierCurveTo(0.3, -0.62, 0.72, -0.42, 0.62, 0.18);
  ctx.bezierCurveTo(0.54, 0.72, -0.54, 0.74, -0.62, 0.22);
  ctx.bezierCurveTo(-0.68, -0.16, -0.46, -0.3, -0.4, -0.62);
  ctx.bezierCurveTo(-0.24, -0.42, -0.08, -0.44, 0.08, -1);
  ctx.closePath();
}

function drawNotePath(ctx) {
  ctx.beginPath();
  ctx.ellipse(-0.35, 0.52, 0.4, 0.32, 0, 0, PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-0.02, 0.5);
  ctx.lineTo(-0.02, -0.9);
  ctx.lineTo(0.62, -0.6);
  ctx.lineTo(0.62, -0.34);
  ctx.lineTo(-0.02, -0.6);
  ctx.fill();
}

function armAngle(s, mood, side, extra = 0) {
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
  if (side === 1) ang += extra;
  return ang;
}

function drawFeet(ctx, s, r, d, fill, ink, dx = 0.38, y = 0.86, w = 0.36, h = 0.24) {
  const t = s.animT;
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

function drawArms(ctx, s, r, d, mood, fill, ink, ax = 0.96, ay = 0.18, extra = 0) {
  const len = 0.4;
  const thick = 0.21;
  for (let side = 0; side < 2; side++) {
    const sgn = side === 0 ? -1 : 1;
    const ang = armAngle(s, mood, side, extra);
    ctx.save();
    ctx.translate(sgn * ax * r, ay * r);
    ctx.scale(sgn, 1);
    ctx.rotate(ang * DEG);
    drawOval(ctx, -0.06 * r, (-thick / 2) * r, len * r, thick * r, fill, ink, 1.3 * d);
    ctx.restore();
  }
}

// Shared organic face engine (Gemmy, Kitsu, Frost, Mochi, Cinder, Mist, Lotl)
function drawSharedFace(ctx, s, r, d, mood, spec) {
  const eyeY = spec.eyeY * r;
  const eyeDX = spec.eyeDX * r;
  const eyeW = spec.eyeW * r;
  const eyeH = spec.eyeH * r;
  const pupil = spec.pupil || "#1B1840";
  const ink = spec.ink || "#2E2A6B";
  const cheek = spec.cheek || "#FF8FB8";
  const tongue = spec.tongue || "#FF7A9A";

  // Cheek blush
  const blushAlpha =
    mood === Mood.LOVE ? 0.62 : mood === Mood.HAPPY ? 0.45 : mood === Mood.SLEEP ? 0.22 : 0.28;
  for (const sgn of SIDES) {
    drawOval(
      ctx,
      sgn * (spec.cheekDX || 0.6) * r - 0.15 * r,
      (spec.cheekY || 0.11) * r - 0.08 * r,
      0.3 * r,
      0.16 * r,
      hexToRgba(cheek, blushAlpha),
      null,
      0
    );
  }

  // Eyes
  const lx = s.lookX * (spec.plainEyes ? 0.04 : 0.07) * r;
  const ly = s.lookY * (spec.plainEyes ? 0.03 : 0.05) * r;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const sgn of SIDES) {
    const ex = sgn * eyeDX;
    if (mood === Mood.SLEEP || s.blink > 0.72) {
      ctx.beginPath();
      ctx.moveTo(ex - eyeW * 0.75, eyeY);
      ctx.quadraticCurveTo(ex, eyeY + eyeH * 0.35, ex + eyeW * 0.75, eyeY);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.0 * d;
      ctx.stroke();
    } else if (mood === Mood.HAPPY) {
      ctx.beginPath();
      ctx.moveTo(ex - eyeW * 0.85, eyeY + eyeH * 0.22);
      ctx.quadraticCurveTo(ex, eyeY - eyeH * 0.65, ex + eyeW * 0.85, eyeY + eyeH * 0.22);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2 * d;
      ctx.stroke();
    } else if (mood === Mood.LOVE) {
      const hs = Math.max(eyeW, 0.14 * r) * (1 + 0.12 * Math.sin(s.animT * 10));
      ctx.save();
      ctx.translate(ex, eyeY);
      ctx.scale(hs, hs);
      drawHeartPath(ctx);
      ctx.fillStyle = HEART_COLOR;
      ctx.fill();
      ctx.restore();
    } else if (mood === Mood.DIZZY) {
      const ssz = Math.max(eyeW * 0.75, 0.11 * r);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.0 * d;
      ctx.beginPath();
      ctx.moveTo(ex - ssz, eyeY - ssz);
      ctx.lineTo(ex + ssz, eyeY + ssz);
      ctx.moveTo(ex + ssz, eyeY - ssz);
      ctx.lineTo(ex - ssz, eyeY + ssz);
      ctx.stroke();
    } else if (mood === Mood.ANGRY) {
      ctx.save();
      ctx.translate(ex, eyeY);
      ctx.rotate(-sgn * 18 * DEG);
      drawOval(ctx, -eyeW * 0.85, -eyeH * 0.55, eyeW * 1.7, eyeH * 1.1, pupil, null, 0);
      ctx.beginPath();
      ctx.arc(-eyeW * 0.25, -eyeH * 0.2, Math.max(1.5 * d, eyeW * 0.22), 0, PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.restore();
    } else if (spec.plainEyes) {
      const openH = eyeH * (mood === Mood.SURPRISED ? 1.25 : 1 - s.blink * 0.8);
      drawOval(
        ctx,
        ex + lx - eyeW,
        eyeY + ly - openH,
        eyeW * 2,
        openH * 2,
        pupil,
        null,
        0
      );
      ctx.beginPath();
      ctx.arc(ex + lx - eyeW * 0.3, eyeY + ly - openH * 0.35, Math.max(1.4 * d, eyeW * 0.36), 0, PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
    } else {
      const openScale = Math.max(0.15, (1 - s.blink * 0.9) * (mood === Mood.SURPRISED ? 1.15 : 1));
      const eh = eyeH * openScale;
      drawOval(ctx, ex - eyeW, eyeY - eh, eyeW * 2, eh * 2, "#FFFFFF", ink, 1.4 * d);
      const pw = eyeW * 0.7;
      const ph = eh * 0.72;
      drawOval(ctx, ex + lx - pw, eyeY + ly - ph, pw * 2, ph * 2, pupil, null, 0);
      ctx.beginPath();
      ctx.arc(ex + lx - pw * 0.32, eyeY + ly - ph * 0.35, Math.max(1.6 * d, pw * 0.34), 0, PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
    }
  }

  // Mouth
  const my = (spec.mouthY || 0.3) * r;
  const ms = spec.mouthScale || 1;
  const open = Math.max(s.yawn, s.mouthOpen);

  if (open > 0.08) {
    drawOval(ctx, -0.14 * r * ms, my - 0.05 * r, 0.28 * r * ms, (0.08 + 0.22 * open) * r, "#5A1830", ink, 1.5 * d);
  } else if (mood === Mood.HAPPY || mood === Mood.LOVE) {
    ctx.beginPath();
    ctx.ellipse(0, my - 0.02 * r, 0.2 * r * ms, 0.14 * r * ms, 0, 0, PI);
    ctx.closePath();
    ctx.fillStyle = "#5A1830";
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6 * d;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, my + 0.07 * r * ms, 0.1 * r * ms, 0.05 * r * ms, 0, 0, PI * 2);
    ctx.fillStyle = tongue;
    ctx.fill();

    if (spec.fang) {
      ctx.beginPath();
      ctx.moveTo(0.08 * r * ms, my - 0.01 * r);
      ctx.lineTo(0.14 * r * ms, my - 0.01 * r);
      ctx.lineTo(0.11 * r * ms, my + 0.06 * r);
      ctx.closePath();
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
    }
  } else if (mood === Mood.SURPRISED) {
    drawOval(ctx, -0.07 * r * ms, my - 0.04 * r, 0.14 * r * ms, 0.16 * r * ms, "#5A1830", ink, 1.5 * d);
  } else if (mood === Mood.ANGRY || mood === Mood.DIZZY) {
    ctx.beginPath();
    ctx.moveTo(-0.18 * r * ms, my + 0.06 * r);
    ctx.quadraticCurveTo(0, my - 0.08 * r, 0.18 * r * ms, my + 0.06 * r);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.9 * d;
    ctx.stroke();
  } else if (spec.animalMouth) {
    ctx.beginPath();
    ctx.moveTo(-0.16 * r * ms, my);
    ctx.quadraticCurveTo(-0.08 * r * ms, my + 0.09 * r, 0, my);
    ctx.quadraticCurveTo(0.08 * r * ms, my + 0.09 * r, 0.16 * r * ms, my);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8 * d;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(0, my - 0.03 * r, 0.15 * r * ms, 0.09 * r * ms, 0, 20 * DEG, 160 * DEG);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8 * d;
    ctx.stroke();
  }
}

function drawWaitingBadge(ctx, s, cx, cy, r) {
  if (!s.waitingBadge || s.waitingBadge <= 0) return;
  const bx = cx + r * 0.82;
  const by = cy - r * 0.96;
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

function drawParticles(ctx, s, accentColor = "#FFE27A") {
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
        ctx.fillStyle = hexToRgba(accentColor, alpha);
        ctx.fillRect(-0.6, -0.6, 1.2, 1.2);
      } else if (p.variant === FX_GLINT) {
        drawStarPath(ctx);
        ctx.fillStyle = hexToRgba(accentColor, alpha);
        ctx.fill();
      } else if (p.variant === FX_WISP) {
        drawFlamePath(ctx);
        ctx.fillStyle = hexToRgba(accentColor, alpha * 0.9);
        ctx.fill();
      } else if (p.variant === FX_FIRE) {
        drawFlamePath(ctx);
        ctx.fillStyle = hexToRgba("#FF8A3D", alpha);
        ctx.fill();
        ctx.scale(0.55, 0.55);
        drawFlamePath(ctx);
        ctx.fillStyle = hexToRgba("#FFE27A", alpha);
        ctx.fill();
      } else if (p.variant === FX_SMOKE) {
        ctx.beginPath();
        ctx.arc(0, 0, 0.85, 0, PI * 2);
        ctx.fillStyle = hexToRgba("#B9B9C8", alpha * 0.72);
        ctx.fill();
      } else if (p.variant === FX_SNOW) {
        ctx.beginPath();
        ctx.arc(0, 0, 0.75, 0, PI * 2);
        ctx.fillStyle = hexToRgba("#E6F6FF", alpha);
        ctx.fill();
      } else if (p.variant === FX_WOOD) {
        ctx.fillStyle = hexToRgba("#B07A45", alpha);
        ctx.fillRect(-0.85, -0.35, 1.7, 0.7);
      } else if (p.variant === FX_NOTE) {
        ctx.fillStyle = hexToRgba("#B48CFF", alpha);
        drawNotePath(ctx);
      } else if (p.variant === FX_BUBBLE) {
        ctx.beginPath();
        ctx.arc(0, 0, 0.9, 0, PI * 2);
        ctx.fillStyle = hexToRgba("#8FD3FF", alpha * 0.28);
        ctx.fill();
        ctx.strokeStyle = hexToRgba("#8FD3FF", alpha * 0.92);
        ctx.lineWidth = 0.24;
        ctx.stroke();
      } else {
        drawSparklePath(ctx);
        ctx.fillStyle = hexToRgba(accentColor, alpha);
        ctx.fill();
      }
    } else {
      drawSparklePath(ctx);
      ctx.fillStyle = hexToRgba(accentColor, alpha);
      ctx.fill();
    }
    ctx.restore();
  }
}

// ========================================================================= INDIVIDUAL PET ARTWORKS

function drawGemmy(ctx, s, r, d, mood, pal) {
  const extra = s.trick === Trick.SPECIAL ? -70 * Math.sin(s.trickP() * PI) : 0;
  drawFeet(ctx, s, r, d, pal.limb, pal.ink, 0.36, 0.88, 0.36, 0.24);
  drawArms(ctx, s, r, d, mood, pal.limb, pal.ink, 0.98, 0.18, extra);

  ctx.beginPath();
  ctx.moveTo(0, -1.05 * r);
  ctx.bezierCurveTo(0.62 * r, -1.05 * r, 1.02 * r, -0.45 * r, 1.02 * r, 0.15 * r);
  ctx.bezierCurveTo(1.02 * r, 0.7 * r, 0.6 * r, 0.98 * r, 0, 0.98 * r);
  ctx.bezierCurveTo(-0.6 * r, 0.98 * r, -1.02 * r, 0.7 * r, -1.02 * r, 0.15 * r);
  ctx.bezierCurveTo(-1.02 * r, -0.45 * r, -0.62 * r, -1.05 * r, 0, -1.05 * r);
  ctx.closePath();
  ctx.fillStyle = makeVerticalGrad(ctx, r, pal.body);
  ctx.fill();
  if (mood === Mood.ANGRY) {
    ctx.fillStyle = "rgba(255,59,59,0.28)";
    ctx.fill();
  }
  drawOval(ctx, -0.55 * r, 0.18 * r, 1.1 * r, 0.66 * r, "rgba(255,255,255,0.16)", null, 0);
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.2 * d;
  ctx.stroke();
  drawOval(ctx, -0.68 * r, -0.82 * r, 0.36 * r, 0.2 * r, "rgba(255,255,255,0.6)", null, 0);

  // Star antenna
  const ang = s.antenna.v * DEG;
  const tipX = Math.sin(ang) * 0.62 * r;
  const tipY = -1.02 * r - Math.cos(ang) * 0.62 * r;
  ctx.beginPath();
  ctx.moveTo(0, -1.02 * r);
  ctx.quadraticCurveTo(tipX * 0.45, -1.32 * r, tipX, tipY);
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.2 * d;
  ctx.lineCap = "round";
  ctx.stroke();

  const starScale = (mood === Mood.THINKING ? 1.2 : 1) * 0.28 * r;
  ctx.save();
  ctx.translate(tipX, tipY);
  ctx.rotate((s.antenna.v * 0.4 + Math.sin(s.animT * 2.5) * 6) * DEG);
  ctx.scale(starScale, starScale);
  drawStarPath(ctx);
  ctx.fillStyle = pal.gem;
  ctx.fill();
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 0.16;
  ctx.stroke();
  ctx.restore();

  drawSharedFace(ctx, s, r, d, mood, { ink: pal.ink });

  const ty = s.treatY(0.3 * r);
  if (ty !== null) {
    ctx.save();
    ctx.translate(0, ty);
    ctx.rotate(s.trickT * 6);
    ctx.scale(0.32 * r, 0.32 * r);
    drawStarPath(ctx);
    ctx.fillStyle = "#FFC85A";
    ctx.fill();
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 0.16;
    ctx.stroke();
    ctx.restore();
  }
}

function drawKitsu(ctx, s, r, d, mood, pal, optIdx) {
  const tailCounts = [1, 3, 5, 7, 9];
  const nTails = tailCounts[Math.max(0, Math.min(4, optIdx ?? 4))];
  const pose = s.pose.v;
  const spread = 1 + Math.max(0, pose) * 0.9;
  const sway = Math.sin(s.animT * 2.8) * 6;

  // Fanned fluffy tails behind body
  for (let i = 0; i < nTails; i++) {
    const frac = nTails === 1 ? 0 : (i / (nTails - 1) - 0.5) * 2;
    const baseAngle = (frac * 72 * spread + sway * (1 + Math.abs(frac) * 0.35)) * DEG;
    ctx.save();
    ctx.translate(0, 0.28 * r);
    ctx.rotate(baseAngle);
    const tailLen = (1.68 + (s.trick === Trick.SPECIAL ? 0.25 : 0)) * r;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-0.34 * r, -0.45 * tailLen, -0.3 * r, -0.9 * tailLen, 0.04 * r, -tailLen);
    ctx.bezierCurveTo(0.36 * r, -0.82 * tailLen, 0.3 * r, -0.4 * tailLen, 0, 0);
    ctx.closePath();
    ctx.fillStyle = pal.fur[1];
    ctx.fill();
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.5 * d;
    ctx.stroke();

    // Colored tail tip
    ctx.beginPath();
    ctx.ellipse(0.02 * r, -tailLen * 0.86, 0.16 * r, 0.2 * r, 0, 0, PI * 2);
    ctx.fillStyle = pal.tip;
    ctx.fill();
    ctx.restore();
  }

  drawFeet(ctx, s, r, d, pal.socks, pal.ink, 0.36, 0.88, 0.34, 0.24);
  drawArms(ctx, s, r, d, mood, pal.socks, pal.ink, 0.95, 0.22);

  // Fox ears
  for (const sgn of SIDES) {
    const droop = mood === Mood.ANGRY ? -24 : mood === Mood.SLEEP ? 16 : Math.sin(s.blink * PI) * -8;
    ctx.save();
    ctx.translate(sgn * 0.62 * r, -0.78 * r);
    ctx.scale(sgn, 1);
    ctx.rotate((18 + droop) * DEG);
    ctx.beginPath();
    ctx.moveTo(-0.27 * r, 0.08 * r);
    ctx.quadraticCurveTo(-0.06 * r, -0.5 * r, 0.14 * r, -0.76 * r);
    ctx.quadraticCurveTo(0.32 * r, -0.34 * r, 0.28 * r, 0.1 * r);
    ctx.closePath();
    ctx.fillStyle = pal.fur[0];
    ctx.fill();
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 2.0 * d;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-0.14 * r, 0.04 * r);
    ctx.quadraticCurveTo(0, -0.32 * r, 0.11 * r, -0.52 * r);
    ctx.quadraticCurveTo(0.18 * r, -0.24 * r, 0.17 * r, 0.05 * r);
    ctx.closePath();
    ctx.fillStyle = pal.innerEar;
    ctx.fill();
    ctx.restore();
  }

  // Body
  ctx.beginPath();
  ctx.moveTo(0, -0.95 * r);
  ctx.bezierCurveTo(0.62 * r, -0.95 * r, r, -0.48 * r, r, 0.12 * r);
  ctx.bezierCurveTo(r, 0.7 * r, 0.6 * r, 0.98 * r, 0, 0.98 * r);
  ctx.bezierCurveTo(-0.6 * r, 0.98 * r, -r, 0.7 * r, -r, 0.12 * r);
  ctx.bezierCurveTo(-r, -0.48 * r, -0.62 * r, -0.95 * r, 0, -0.95 * r);
  ctx.closePath();
  ctx.fillStyle = makeVerticalGrad(ctx, r, pal.fur);
  ctx.fill();

  // Cream mask
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(0.22 * r, -0.06 * r, 0.62 * r, -0.06 * r, 0.98 * r, 0.12 * r);
  ctx.bezierCurveTo(0.86 * r, 0.42 * r, 0.42 * r, 0.62 * r, 0, 0.62 * r);
  ctx.bezierCurveTo(-0.42 * r, 0.62 * r, -0.86 * r, 0.42 * r, -0.98 * r, 0.12 * r);
  ctx.bezierCurveTo(-0.62 * r, -0.06 * r, -0.22 * r, -0.06 * r, 0, 0);
  ctx.closePath();
  ctx.fillStyle = pal.cream;
  ctx.fill();

  // Chest tuft
  ctx.beginPath();
  ctx.ellipse(0, 0.78 * r, 0.34 * r, 0.18 * r, 0, 0, PI * 2);
  ctx.fillStyle = pal.cream;
  ctx.fill();

  // Outline body
  ctx.beginPath();
  ctx.moveTo(0, -0.95 * r);
  ctx.bezierCurveTo(0.62 * r, -0.95 * r, r, -0.48 * r, r, 0.12 * r);
  ctx.bezierCurveTo(r, 0.7 * r, 0.6 * r, 0.98 * r, 0, 0.98 * r);
  ctx.bezierCurveTo(-0.6 * r, 0.98 * r, -r, 0.7 * r, -r, 0.12 * r);
  ctx.bezierCurveTo(-r, -0.48 * r, -0.62 * r, -0.95 * r, 0, -0.95 * r);
  ctx.closePath();
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.2 * d;
  ctx.stroke();

  // Cute fox nose
  drawOval(ctx, -0.08 * r, 0.11 * r, 0.16 * r, 0.11 * r, pal.ink, null, 0);

  drawSharedFace(ctx, s, r, d, mood, {
    eyeY: -0.14,
    eyeDX: 0.36,
    eyeW: 0.2,
    eyeH: 0.24,
    mouthY: 0.34,
    mouthScale: 0.9,
    cheekY: 0.14,
    cheekDX: 0.62,
    animalMouth: true,
    ink: pal.ink,
  });
}

function drawFrost(ctx, s, r, d, mood, pal, optIdx) {
  const hasAxe = optIdx !== 1;
  const chopAngle =
    hasAxe && s.trick === Trick.SPECIAL
      ? -65 + Math.sin(s.trickT * 13) * 58
      : 0;

  drawFeet(ctx, s, r, d, pal.fur[2], pal.ink, 0.38, 0.88, 0.38, 0.26);
  drawArms(ctx, s, r, d, mood, pal.fur[1], pal.ink, 0.96, 0.2, chopAngle);

  // Round bear ears
  for (const sgn of SIDES) {
    drawOval(ctx, sgn * 0.65 * r - 0.25 * r, -0.95 * r, 0.5 * r, 0.48 * r, pal.fur[1], pal.ink, 2 * d);
    drawOval(ctx, sgn * 0.65 * r - 0.13 * r, -0.84 * r, 0.26 * r, 0.25 * r, pal.innerEar, null, 0);
  }

  // Body
  ctx.beginPath();
  ctx.moveTo(0, -0.92 * r);
  ctx.bezierCurveTo(0.62 * r, -0.92 * r, r, -0.5 * r, r, 0.12 * r);
  ctx.bezierCurveTo(r, 0.72 * r, 0.62 * r, 0.98 * r, 0, 0.98 * r);
  ctx.bezierCurveTo(-0.62 * r, 0.98 * r, -r, 0.72 * r, -r, 0.12 * r);
  ctx.bezierCurveTo(-r, -0.5 * r, -0.62 * r, -0.92 * r, 0, -0.92 * r);
  ctx.closePath();
  ctx.fillStyle = makeVerticalGrad(ctx, r, pal.fur);
  ctx.fill();
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.2 * d;
  ctx.stroke();

  // Muzzle
  drawOval(ctx, -0.34 * r, 0.04 * r, 0.68 * r, 0.44 * r, pal.muzzle, null, 0);
  drawOval(ctx, -0.12 * r, 0.07 * r, 0.24 * r, 0.15 * r, pal.ink, null, 0);

  // Scarf
  ctx.beginPath();
  ctx.moveTo(-0.94 * r, 0.36 * r);
  ctx.quadraticCurveTo(0, 0.6 * r, 0.94 * r, 0.36 * r);
  ctx.lineTo(0.88 * r, 0.62 * r);
  ctx.quadraticCurveTo(0, 0.86 * r, -0.88 * r, 0.62 * r);
  ctx.closePath();
  ctx.fillStyle = pal.scarf;
  ctx.fill();
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 1.6 * d;
  ctx.stroke();

  // Scarf hanging end
  ctx.save();
  ctx.translate(-0.56 * r, 0.6 * r);
  ctx.rotate((s.antenna.v * 0.6 + Math.sin(s.animT * 2.5) * 6) * DEG);
  roundRectPath(ctx, -0.12 * r, 0, 0.25 * r, 0.48 * r, 0.08 * r);
  ctx.fillStyle = pal.scarf;
  ctx.fill();
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 1.4 * d;
  ctx.stroke();
  ctx.fillStyle = pal.stripe;
  ctx.fillRect(-0.1 * r, 0.28 * r, 0.21 * r, 0.08 * r);
  ctx.restore();

  drawSharedFace(ctx, s, r, d, mood, {
    eyeY: -0.16,
    eyeDX: 0.36,
    eyeW: 0.085,
    eyeH: 0.11,
    mouthY: 0.36,
    mouthScale: 0.85,
    cheekY: 0.08,
    cheekDX: 0.64,
    plainEyes: true,
    animalMouth: true,
    pupil: "#1F2A36",
    ink: pal.ink,
  });

  // Optional little wood axe in right paw
  if (hasAxe) {
    const swing = armAngle(s, mood, 1, chopAngle);
    ctx.save();
    ctx.translate(0.96 * r, 0.2 * r);
    ctx.rotate(swing * DEG);
    roundRectPath(ctx, 0.16 * r, -0.06 * r, 0.88 * r, 0.12 * r, 0.05 * r);
    ctx.fillStyle = "#B07A45";
    ctx.fill();
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.4 * d;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0.76 * r, 0.02 * r);
    ctx.lineTo(1.04 * r, 0.02 * r);
    ctx.quadraticCurveTo(1.14 * r, 0.26 * r, 1.08 * r, 0.46 * r);
    ctx.quadraticCurveTo(0.88 * r, 0.54 * r, 0.72 * r, 0.44 * r);
    ctx.closePath();
    ctx.fillStyle = "#C9D3DE";
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawMochi(ctx, s, r, d, mood, pal, optIdx) {
  const hasBell = optIdx !== 1;
  const puff = mood === Mood.ANGRY ? 1.5 : 1;

  // Cat tail curving behind
  ctx.save();
  ctx.translate(0.75 * r, 0.55 * r);
  const swish = Math.sin(s.animT * (mood === Mood.HAPPY ? 6 : 2.2)) * 0.28 * r;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(0.65 * r, 0.05 * r, 0.85 * r + swish, -0.55 * r, 0.42 * r + swish, -0.82 * r);
  ctx.lineCap = "round";
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = (0.22 * puff * r) + 2.6 * d;
  ctx.stroke();
  ctx.strokeStyle = pal.fur[1];
  ctx.lineWidth = 0.22 * puff * r;
  ctx.stroke();
  ctx.restore();

  drawFeet(ctx, s, r, d, pal.fur[2], pal.ink, 0.36, 0.88, 0.34, 0.22);
  drawArms(ctx, s, r, d, mood, pal.fur[1], pal.ink, 0.96, 0.22);

  // Cat ears
  for (const sgn of SIDES) {
    const flat = mood === Mood.ANGRY ? 34 : mood === Mood.SLEEP ? 12 : 0;
    ctx.save();
    ctx.translate(sgn * 0.58 * r, -0.76 * r);
    ctx.scale(sgn, 1);
    ctx.rotate((10 + flat) * DEG);
    ctx.beginPath();
    ctx.moveTo(-0.26 * r, 0.08 * r);
    ctx.quadraticCurveTo(-0.08 * r, -0.36 * r, 0.08 * r, -0.56 * r);
    ctx.quadraticCurveTo(0.26 * r, -0.22 * r, 0.26 * r, 0.1 * r);
    ctx.closePath();
    ctx.fillStyle = pal.fur[0];
    ctx.fill();
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 2 * d;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-0.13 * r, 0.05 * r);
    ctx.quadraticCurveTo(-0.02 * r, -0.24 * r, 0.07 * r, -0.38 * r);
    ctx.quadraticCurveTo(0.16 * r, -0.15 * r, 0.15 * r, 0.06 * r);
    ctx.closePath();
    ctx.fillStyle = pal.innerEar;
    ctx.fill();
    ctx.restore();
  }

  // Body
  ctx.beginPath();
  ctx.moveTo(0, -0.86 * r);
  ctx.bezierCurveTo(0.66 * r, -0.86 * r, 1.05 * r, -0.45 * r, 1.05 * r, 0.18 * r);
  ctx.bezierCurveTo(1.05 * r, 0.74 * r, 0.62 * r, 0.96 * r, 0, 0.96 * r);
  ctx.bezierCurveTo(-0.62 * r, 0.96 * r, -1.05 * r, 0.74 * r, -1.05 * r, 0.18 * r);
  ctx.bezierCurveTo(-1.05 * r, -0.45 * r, -0.66 * r, -0.86 * r, 0, -0.86 * r);
  ctx.closePath();
  ctx.fillStyle = makeVerticalGrad(ctx, r, pal.fur);
  ctx.fill();

  if (pal.muzzle) {
    drawOval(ctx, -0.64 * r, 0.02 * r, 1.28 * r, 0.88 * r, pal.muzzle, null, 0);
  }
  if (pal.stripes) {
    ctx.strokeStyle = pal.stripes;
    ctx.lineWidth = 0.07 * r;
    ctx.lineCap = "round";
    for (const dx of [-0.14, 0, 0.14]) {
      ctx.beginPath();
      ctx.moveTo(dx * r, -0.82 * r);
      ctx.lineTo(dx * r, -0.58 * r);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.2 * d;
  ctx.stroke();

  // Whiskers
  ctx.strokeStyle = pal.whisker;
  ctx.lineWidth = 1.4 * d;
  for (const sgn of SIDES) {
    for (const dy of [-0.04, 0.1]) {
      ctx.beginPath();
      ctx.moveTo(sgn * 0.56 * r, dy * r);
      ctx.lineTo(sgn * 0.98 * r, (dy + Math.sin(s.animT * 3) * 0.02) * r);
      ctx.stroke();
    }
  }

  // Collar + optional golden bell
  if (hasBell) {
    ctx.beginPath();
    ctx.moveTo(-0.68 * r, 0.66 * r);
    ctx.quadraticCurveTo(0, 0.84 * r, 0.68 * r, 0.66 * r);
    ctx.strokeStyle = "#FF6B7E";
    ctx.lineWidth = 0.13 * r;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0.78 * r, 0.14 * r, 0, PI * 2);
    ctx.fillStyle = "#FFD659";
    ctx.fill();
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.3 * d;
    ctx.stroke();
  }

  // Triangle cat nose
  ctx.beginPath();
  ctx.moveTo(-0.07 * r, 0.1 * r);
  ctx.lineTo(0.07 * r, 0.1 * r);
  ctx.lineTo(0, 0.18 * r);
  ctx.closePath();
  ctx.fillStyle = pal.nose;
  ctx.fill();

  drawSharedFace(ctx, s, r, d, mood, {
    eyeY: -0.14,
    eyeDX: 0.38,
    eyeW: 0.2,
    eyeH: 0.23,
    mouthY: 0.28,
    mouthScale: 0.85,
    cheekY: 0.1,
    cheekDX: 0.66,
    animalMouth: true,
    ink: pal.ink,
  });
}

function drawCinder(ctx, s, r, d, mood, pal) {
  const flap = Math.sin(s.animT * (s.held || s.hop < 0 ? 16 : 2.6)) * (s.held ? 22 : 6);

  // Spade dragon tail
  ctx.save();
  ctx.translate(0.68 * r, 0.52 * r);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(0.8 * r, 0.2 * r, 1.0 * r, -0.35 * r);
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 0.2 * r + 2.6 * d;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.strokeStyle = pal.scales[1];
  ctx.lineWidth = 0.2 * r;
  ctx.stroke();

  ctx.save();
  ctx.translate(1.0 * r, -0.35 * r);
  ctx.scale(0.24 * r, 0.24 * r);
  drawHeartPath(ctx);
  ctx.fillStyle = pal.scales[2];
  ctx.fill();
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 0.18;
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // Bat wings
  for (const sgn of SIDES) {
    ctx.save();
    ctx.translate(sgn * 0.78 * r, -0.18 * r);
    ctx.scale(sgn, 1);
    ctx.rotate(flap * DEG);
    ctx.beginPath();
    ctx.moveTo(0, 0.05 * r);
    ctx.quadraticCurveTo(0.35 * r, -0.62 * r, 0.96 * r, -0.6 * r);
    ctx.lineTo(0.82 * r, -0.3 * r);
    ctx.quadraticCurveTo(0.75 * r, -0.1 * r, 0.56 * r, -0.06 * r);
    ctx.quadraticCurveTo(0.35 * r, 0.14 * r, 0, 0.05 * r);
    ctx.closePath();
    ctx.fillStyle = pal.wing;
    ctx.fill();
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.6 * d;
    ctx.stroke();
    ctx.restore();
  }

  drawFeet(ctx, s, r, d, pal.scales[2], pal.ink, 0.36, 0.88, 0.36, 0.24);
  drawArms(ctx, s, r, d, mood, pal.scales[1], pal.ink, 0.95, 0.22);

  // Horns
  for (const sgn of SIDES) {
    ctx.save();
    ctx.translate(sgn * 0.44 * r, -0.84 * r);
    ctx.scale(sgn, 1);
    ctx.beginPath();
    ctx.moveTo(-0.11 * r, 0.04 * r);
    ctx.quadraticCurveTo(-0.02 * r, -0.2 * r, 0.12 * r, -0.36 * r);
    ctx.quadraticCurveTo(0.14 * r, -0.12 * r, 0.12 * r, 0.06 * r);
    ctx.closePath();
    ctx.fillStyle = pal.horn;
    ctx.fill();
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.6 * d;
    ctx.stroke();
    ctx.restore();
  }

  // Body
  ctx.beginPath();
  ctx.moveTo(0, -0.98 * r);
  ctx.bezierCurveTo(0.58 * r, -0.98 * r, 0.98 * r, -0.4 * r, 0.98 * r, 0.2 * r);
  ctx.bezierCurveTo(0.98 * r, 0.74 * r, 0.6 * r, 0.98 * r, 0, 0.98 * r);
  ctx.bezierCurveTo(-0.6 * r, 0.98 * r, -0.98 * r, 0.74 * r, -0.98 * r, 0.2 * r);
  ctx.bezierCurveTo(-0.98 * r, -0.4 * r, -0.58 * r, -0.98 * r, 0, -0.98 * r);
  ctx.closePath();
  ctx.fillStyle = makeVerticalGrad(ctx, r, pal.scales);
  ctx.fill();

  // Belly plate
  drawOval(ctx, -0.54 * r, 0.28 * r, 1.08 * r, 0.64 * r, pal.belly, pal.ink, 1.3 * d);

  ctx.beginPath();
  ctx.moveTo(0, -0.98 * r);
  ctx.bezierCurveTo(0.58 * r, -0.98 * r, 0.98 * r, -0.4 * r, 0.98 * r, 0.2 * r);
  ctx.bezierCurveTo(0.98 * r, 0.74 * r, 0.6 * r, 0.98 * r, 0, 0.98 * r);
  ctx.bezierCurveTo(-0.6 * r, 0.98 * r, -0.98 * r, 0.74 * r, -0.98 * r, 0.2 * r);
  ctx.bezierCurveTo(-0.98 * r, -0.4 * r, -0.58 * r, -0.98 * r, 0, -0.98 * r);
  ctx.closePath();
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.2 * d;
  ctx.stroke();

  drawSharedFace(ctx, s, r, d, mood, {
    eyeY: -0.18,
    eyeDX: 0.35,
    eyeW: 0.21,
    eyeH: 0.25,
    mouthY: 0.28,
    cheekY: 0.08,
    cheekDX: 0.62,
    fang: true,
    ink: pal.ink,
  });
}

function drawMist(ctx, s, r, d, mood, pal) {
  let vis = 1;
  if (s.trick === Trick.SPECIAL) {
    const t = s.trickT;
    if (t < 0.6) vis = 1 - 0.9 * (t / 0.6);
    else if (t < 1.35) vis = 0.1 + 0.04 * Math.sin(t * 12);
    else vis = Math.min(1, 0.1 + (t - 1.35) / 0.15);
  }

  ctx.save();
  ctx.globalAlpha *= vis;

  // Ambient glow halo
  const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1.45 * r);
  rg.addColorStop(0, hexToRgba(pal.glow, mood === Mood.THINKING ? 0.6 : 0.35));
  rg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.beginPath();
  ctx.arc(0, 0, 1.45 * r, 0, PI * 2);
  ctx.fillStyle = rg;
  ctx.fill();

  // Floating ghost nubs (little arms)
  drawArms(ctx, s, r, d, mood, pal.sheet[1], pal.ink, 0.92, 0.18);

  // Flowing ghost sheet with rippling bottom hem
  const wave = Math.sin(s.animT * 3.5);
  ctx.beginPath();
  ctx.moveTo(0, -1.0 * r);
  ctx.bezierCurveTo(0.68 * r, -1.0 * r, 0.98 * r, -0.45 * r, 0.98 * r, 0.25 * r);
  ctx.lineTo(0.95 * r, 0.85 * r + wave * 0.05 * r);
  ctx.quadraticCurveTo(0.7 * r, 1.05 * r - wave * 0.06 * r, 0.48 * r, 0.84 * r);
  ctx.quadraticCurveTo(0.24 * r, 1.04 * r + wave * 0.06 * r, 0, 0.84 * r);
  ctx.quadraticCurveTo(-0.24 * r, 1.04 * r - wave * 0.06 * r, -0.48 * r, 0.84 * r);
  ctx.quadraticCurveTo(-0.7 * r, 1.05 * r + wave * 0.06 * r, -0.95 * r, 0.85 * r - wave * 0.05 * r);
  ctx.lineTo(-0.98 * r, 0.25 * r);
  ctx.bezierCurveTo(-0.98 * r, -0.45 * r, -0.68 * r, -1.0 * r, 0, -1.0 * r);
  ctx.closePath();

  ctx.fillStyle = makeVerticalGrad(ctx, r, pal.sheet);
  ctx.fill();
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.0 * d;
  ctx.lineJoin = "round";
  ctx.stroke();

  drawSharedFace(ctx, s, r, d, mood, {
    eyeY: -0.14,
    eyeDX: 0.34,
    eyeW: 0.12,
    eyeH: 0.17,
    mouthY: 0.24,
    mouthScale: 0.85,
    cheekY: 0.06,
    cheekDX: 0.58,
    plainEyes: true,
    pupil: "#26233D",
    ink: pal.ink,
  });

  ctx.restore();
}

function drawLotl(ctx, s, r, d, mood, pal) {
  const wiggle = Math.sin(s.animT * (mood === Mood.HAPPY ? 9 : 3)) * 8;

  // Fin tail behind
  ctx.save();
  ctx.translate(0.76 * r, 0.48 * r);
  ctx.rotate(Math.sin(s.animT * 3) * 12 * DEG);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(0.75 * r, -0.15 * r, 1.05 * r, -0.25 * r);
  ctx.quadraticCurveTo(0.8 * r, 0.28 * r, 0, 0.18 * r);
  ctx.closePath();
  ctx.fillStyle = pal.skin[2];
  ctx.fill();
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 1.6 * d;
  ctx.stroke();
  ctx.restore();

  drawFeet(ctx, s, r, d, pal.skin[2], pal.ink, 0.38, 0.88, 0.34, 0.22);
  drawArms(ctx, s, r, d, mood, pal.skin[1], pal.ink, 1.0, 0.26);

  // 3 feathery gills per side
  for (const sgn of SIDES) {
    for (let g = 0; g < 3; g++) {
      ctx.save();
      ctx.translate(sgn * 0.94 * r, (-0.32 + g * 0.22) * r);
      ctx.scale(sgn, 1);
      ctx.rotate(((-16 + g * 18) + wiggle) * DEG);
      ctx.beginPath();
      ctx.moveTo(0, -0.07 * r);
      ctx.quadraticCurveTo(0.32 * r, -0.14 * r, 0.52 * r, -0.08 * r);
      ctx.quadraticCurveTo(0.6 * r, 0, 0.52 * r, 0.08 * r);
      ctx.quadraticCurveTo(0.3 * r, 0.14 * r, 0, 0.07 * r);
      ctx.closePath();
      ctx.fillStyle = g === 1 ? pal.gill : pal.gillDark;
      ctx.fill();
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 1.2 * d;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Wide Axolotl body
  ctx.beginPath();
  ctx.moveTo(0, -0.82 * r);
  ctx.bezierCurveTo(0.72 * r, -0.82 * r, 1.08 * r, -0.45 * r, 1.08 * r, 0.12 * r);
  ctx.bezierCurveTo(1.08 * r, 0.72 * r, 0.65 * r, 0.96 * r, 0, 0.96 * r);
  ctx.bezierCurveTo(-0.65 * r, 0.96 * r, -1.08 * r, 0.72 * r, -1.08 * r, 0.12 * r);
  ctx.bezierCurveTo(-1.08 * r, -0.45 * r, -0.72 * r, -0.82 * r, 0, -0.82 * r);
  ctx.closePath();
  ctx.fillStyle = makeVerticalGrad(ctx, r, pal.skin);
  ctx.fill();
  drawOval(ctx, -0.58 * r, 0.28 * r, 1.16 * r, 0.58 * r, pal.belly, null, 0);

  if (pal.spots) {
    for (const [sx, sy, sr] of [[-0.36, -0.5, 0.07], [0.42, -0.44, 0.06], [0.1, -0.62, 0.05]]) {
      ctx.beginPath();
      ctx.arc(sx * r, sy * r, sr * r, 0, PI * 2);
      ctx.fillStyle = hexToRgba(pal.ink, 0.25);
      ctx.fill();
    }
  }

  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.1 * d;
  ctx.stroke();

  drawSharedFace(ctx, s, r, d, mood, {
    eyeY: -0.14,
    eyeDX: 0.5,
    eyeW: 0.075,
    eyeH: 0.09,
    mouthY: 0.14,
    mouthScale: 1.5,
    cheekY: 0.02,
    cheekDX: 0.66,
    plainEyes: true,
    pupil: "#241B2B",
    cheek: "#FF7FA8",
    ink: pal.ink,
  });

  // Growing bubble on SPECIAL
  if (s.trick === Trick.SPECIAL && s.trickT >= 0.25 && s.trickT < 1.65) {
    const p = Math.min(1, (s.trickT - 0.25) / 1.25);
    const br = 0.85 * p * r;
    ctx.beginPath();
    ctx.arc(0, 0.14 * r - br * 0.55, br, 0, PI * 2);
    ctx.fillStyle = "rgba(143, 211, 255, 0.28)";
    ctx.fill();
    ctx.strokeStyle = "#8FD3FF";
    ctx.lineWidth = 1.6 * d;
    ctx.stroke();
  }
}

function drawBeep(ctx, s, r, d, mood, pal, t) {
  drawFeet(ctx, s, r, d, pal.shell[2], pal.ink, 0.42, 0.86, 0.4, 0.26);
  drawArms(ctx, s, r, d, mood, pal.shell[1], pal.ink, 0.98, 0.18);

  // Antenna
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

  const on = mood === Mood.THINKING ? Math.sin(t * 9) > 0 : mood !== Mood.SLEEP;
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

  if (s.trick === Trick.SPECIAL && s.trickT < 1.5) {
    for (let k = 0; k < 3; k++) {
      const raw = s.trickT * 1.6 + k / 3;
      const ph = raw - Math.floor(raw);
      const rr = (0.25 + ph * 0.85) * r;
      ctx.beginPath();
      ctx.arc(0, -0.46 * r, rr, 210 * DEG, 330 * DEG);
      ctx.strokeStyle = hexToRgba(pal.glow, 1 - ph);
      ctx.lineWidth = 2.4 * d;
      ctx.lineCap = "round";
      ctx.stroke();
    }
  }
  ctx.restore();

  // Bolts
  for (const sgn of SIDES) {
    ctx.beginPath();
    ctx.arc(sgn * r, -0.08 * r, 0.13 * r, 0, PI * 2);
    ctx.fillStyle = pal.shell[2];
    ctx.fill();
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.3 * d;
    ctx.stroke();
  }

  roundRectPath(ctx, -0.98 * r, -0.86 * r, 1.96 * r, 1.66 * r, 0.4 * r);
  ctx.fillStyle = makeVerticalGrad(ctx, r, pal.shell);
  ctx.fill();
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.2 * d;
  ctx.stroke();
  drawOval(ctx, -0.78 * r, -0.8 * r, 0.34 * r, 0.13 * r, "rgba(255,255,255,0.55)", null, 0);

  // Screen & face
  roundRectPath(ctx, -0.72 * r, -0.6 * r, 1.44 * r, 1.0 * r, 0.24 * r);
  ctx.fillStyle = pal.screen;
  ctx.fill();

  const g = mood === Mood.SLEEP ? hexToRgba(pal.glow, 0.45) : pal.glow;
  const ex = 0.3 * r;
  const ey = -0.16 * r;
  const lx = s.lookX * 0.09 * r;
  const ly = s.lookY * 0.06 * r;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (s.trick === Trick.SPECIAL && s.trickT < 1.55) {
    const sy = -0.5 * r + (0.5 - 0.5 * Math.cos(s.trickT * 4.2)) * 0.8 * r;
    ctx.beginPath();
    ctx.moveTo(-0.66 * r, sy);
    ctx.lineTo(0.66 * r, sy);
    ctx.strokeStyle = g;
    ctx.lineWidth = 0.05 * r;
    ctx.stroke();
  } else if (mood === Mood.HAPPY) {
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
      const hs = 0.16 * r;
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
      ctx.strokeStyle = g;
      ctx.lineWidth = 0.08 * r;
      ctx.beginPath();
      ctx.moveTo(sgn * ex - 0.11 * r, ey - 0.11 * r);
      ctx.lineTo(sgn * ex + 0.11 * r, ey + 0.11 * r);
      ctx.moveTo(sgn * ex + 0.11 * r, ey - 0.11 * r);
      ctx.lineTo(sgn * ex - 0.11 * r, ey + 0.11 * r);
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
  } else {
    const open = Math.max(0.12, (1 - s.blink) * (1 - s.yawn * 0.6));
    const h = 0.3 * r * open;
    for (const sgn of SIDES) {
      roundRectPath(ctx, sgn * ex + lx - 0.08 * r, ey + ly - h / 2, 0.16 * r, h, 0.06 * r);
      ctx.fillStyle = g;
      ctx.fill();
    }
  }

  // Beep mouth / progress bar
  const my = 0.2 * r;
  if (mood === Mood.THINKING) {
    roundRectPath(ctx, -0.38 * r, my - 0.05 * r, 0.76 * r, 0.1 * r, 0.05 * r);
    ctx.fillStyle = hexToRgba(pal.glow, 0.3);
    ctx.fill();
    const p = (t * 0.9) % 1;
    roundRectPath(ctx, -0.38 * r + p * 0.52 * r, my - 0.05 * r, 0.24 * r, 0.1 * r, 0.05 * r);
    ctx.fillStyle = g;
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(0, my - 0.02 * r, 0.16 * r, 0.1 * r, 0, 20 * DEG, 160 * DEG);
    ctx.strokeStyle = g;
    ctx.lineWidth = 0.06 * r;
    ctx.stroke();
  }

  roundRectPath(ctx, -0.72 * r, -0.6 * r, 1.44 * r, 1.0 * r, 0.24 * r);
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 1.3 * d;
  ctx.stroke();
}

function drawPackSprite(ctx, r, pack, packLook = {}) {
  const img = getLoadedImage(pack?.dataUrl);
  if (!img) {
    drawOval(ctx, -r, -r, 2 * r, 2 * r, "rgba(129, 140, 248, 0.25)", "#818cf8", 2);
    return;
  }
  const scale = Math.max(0.5, Math.min(2, packLook.size || 1));
  const sz = 2.15 * r * scale;
  const hue = packLook.hue || 0;
  const sat = packLook.sat ?? 1;
  const bright = 1 + (packLook.bright || 0);
  ctx.save();
  if (packLook.mirror) ctx.scale(-1, 1);
  if (hue !== 0 || sat !== 1 || bright !== 1) {
    ctx.filter = `hue-rotate(${hue}deg) saturate(${sat}) brightness(${bright})`;
  }
  ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz);
  ctx.restore();
}

// ========================================================================= MAIN DISPATCH

export function drawPetFrame(ctx, s, opts = {}) {
  const kind = opts.kind || s.kind || "beep";
  const paletteIdx = typeof opts.palette === "number" ? opts.palette : s.palette || 0;
  const optIdx = typeof opts.option === "number" ? opts.option : s.option ?? 0;
  const opacity = typeof opts.opacity === "number" ? opts.opacity : 1;

  const d = s.d;
  const r = s.r;
  const t = s.animT;
  const mood = s.mood();
  const sleeping = mood === Mood.SLEEP;
  const bobScale = kind === "mist" ? 2.2 : 1;
  const bobSpeed = mood === Mood.SLEEP ? 1.3 : mood === Mood.THINKING ? 3.2 : 2.1;

  const bob = s.held ? 0 : Math.sin(t * bobSpeed) * (sleeping ? 1.5 : 3) * d * bobScale;
  const breathe = Math.sin(t * bobSpeed + 1.1) * (sleeping ? 0.035 : 0.018);

  const cx = s.x;
  const cy = s.y + bob + s.hop;

  ctx.save();
  ctx.globalAlpha = Math.max(0.1, Math.min(1, opacity));

  // Ground shadow
  const lift = Math.max(0, Math.min(1, -(bob + s.hop) / (40 * d)));
  const shadowMult = kind === "mist" ? 0.45 : 1;
  const shadowW = r * 1.5 * (1 - 0.35 * lift);
  const shadowAlpha = 0.18 * shadowMult * (1 - 0.5 * lift) * (s.held ? 0.4 : 1);
  drawOval(ctx, cx - shadowW / 2, s.y + r * 1.12, shadowW, r * 0.32, `rgba(0,0,0,${shadowAlpha})`, null, 0);

  const sq = Math.max(-0.35, Math.min(0.35, s.squash.v));
  const sx = (1 + sq) * (1 - breathe * 0.5);
  const sy = (1 - sq) * (1 + breathe);
  const rot = s.tilt.v + s.spin;

  ctx.save();
  ctx.translate(cx, cy);
  if (rot !== 0) ctx.rotate(rot * DEG);
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);

  let fxAccent = "#FFE27A";

  if (kind === "pack") {
    drawPackSprite(ctx, r, opts.pack || s.pack, opts.packLook);
    fxAccent = "#A5B4FC";
  } else if (kind === "beep") {
    const beepPal = BEEP_PALETTES[paletteIdx] || BEEP_PALETTES[0];
    drawBeep(ctx, s, r, d, mood, beepPal, t);
    fxAccent = beepPal.glow;
  } else {
    const meta = getPetMeta(kind);
    const pal = meta.palettes[paletteIdx] || meta.palettes[0];
    if (kind === "gemmy") {
      drawGemmy(ctx, s, r, d, mood, pal);
      fxAccent = pal.gem;
    } else if (kind === "kitsu") {
      drawKitsu(ctx, s, r, d, mood, pal, optIdx);
      fxAccent = pal.fire;
    } else if (kind === "frost") {
      drawFrost(ctx, s, r, d, mood, pal, optIdx);
      fxAccent = "#9FD4FF";
    } else if (kind === "mochi") {
      drawMochi(ctx, s, r, d, mood, pal, optIdx);
      fxAccent = "#FF9FC0";
    } else if (kind === "cinder") {
      drawCinder(ctx, s, r, d, mood, pal);
      fxAccent = "#FF8A3D";
    } else if (kind === "mist") {
      drawMist(ctx, s, r, d, mood, pal);
      fxAccent = pal.glow;
    } else if (kind === "lotl") {
      drawLotl(ctx, s, r, d, mood, pal);
      fxAccent = "#8FD3FF";
    }
  }

  ctx.restore();

  drawWaitingBadge(ctx, s, cx, cy, r);
  drawParticles(ctx, s, fxAccent);
  ctx.restore();
}

export function drawBeepFrame(ctx, s, paletteIdx = 0) {
  return drawPetFrame(ctx, s, { kind: "beep", palette: paletteIdx });
}
