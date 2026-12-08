import { getPetMeta, PET_LINES_BY_KIND, SHARED_LINES } from "./petKinds";

export const Mood = {
  NORMAL: "NORMAL",
  HAPPY: "HAPPY",
  LOVE: "LOVE",
  SURPRISED: "SURPRISED",
  DIZZY: "DIZZY",
  SLEEP: "SLEEP",
  ANGRY: "ANGRY",
  THINKING: "THINKING",
};

export const Trick = {
  NONE: "NONE",
  WANDER: "WANDER",
  WAVE: "WAVE",
  HOP: "HOP",
  SPIN: "SPIN",
  DANCE: "DANCE",
  LOOK_AROUND: "LOOK_AROUND",
  YAWN: "YAWN",
  SPECIAL: "SPECIAL",
  EAT: "EAT",
};

export const P_HEART = 0;
export const P_SPARKLE = 1;
export const P_Z = 2;
export const P_FX = 3;

export const FX_BOLT = 1;
export const FX_PIXEL = 2;
export const FX_GLINT = 3;
export const FX_WISP = 4;
export const FX_SNOW = 5;
export const FX_WOOD = 6;
export const FX_FIRE = 7;
export const FX_SMOKE = 8;
export const FX_NOTE = 9;
export const FX_BUBBLE = 10;

const MAX_PARTICLES = 56;
const PI = Math.PI;

export const BEEP_PALETTES = [
  {
    name: "Silver",
    shell: ["#F4F7FB", "#D9E0EA", "#B5C0D0"],
    ink: "#3A4556",
    screen: "#1B2333",
    glow: "#5CF2FF",
    led: "#FF6B6B",
  },
  {
    name: "Retro",
    shell: ["#F9EEDB", "#E4D3B6", "#C8B392"],
    ink: "#3D2E1E",
    screen: "#2A1F0E",
    glow: "#FFB84D",
    led: "#FF6B6B",
  },
  {
    name: "Rose",
    shell: ["#FFE9F1", "#FFC4D8", "#F59AB8"],
    ink: "#6A2A45",
    screen: "#2A1220",
    glow: "#FFC2E0",
    led: "#7AF0FF",
  },
  {
    name: "Gold",
    shell: ["#FFF4C8", "#FFE08A", "#E3B23C"],
    ink: "#5E4512",
    screen: "#2A1F0A",
    glow: "#FFC94D",
    led: "#7AF0FF",
  },
];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const crossed = (prev, now, at) => prev < at && now >= at;

class Spring1 {
  constructor() {
    this.v = 0;
    this.vel = 0;
  }
  step(target, k, c, dt) {
    this.vel += (k * (target - this.v) - c * this.vel) * dt;
    this.v += this.vel * dt;
  }
}

export class BeepSim {
  constructor(d0 = 1.08) {
    this.d = d0;
    this.boundsW = 0;
    this.boundsH = 0;

    this.kind = "beep";
    this.palette = 0;
    this.option = 0;
    this.nickname = "";
    this.pack = null;
    this.tuning = {
      activity: 2,
      wander: true,
      sleepAfterS: 50,
      speech: true,
      bubbleTime: 1.0,
      agentReact: true,
      effects: true,
      haptics: true,
      restAfterS: 5,
      idleFps: 30,
      moveFps: 0,
    };

    this.x = -1;
    this.y = -1;
    this.vx = 0;
    this.vy = 0;
    this.time = 0;
    this.animT = 0;
    this.greet = true;

    this.speechText = "";
    this.speechVisible = false;
    this.speechUntil = 0;
    this.menuOpen = false;
    this.menuUntil = 0;
    this.hideRequested = false;

    this.held = false;
    this.heldTime = 0;
    this.prevX = 0;
    this.prevY = 0;
    this.dragVx = 0;
    this.dragVy = 0;
    this.shakeFlips = 0;
    this.lastDragSign = 0;

    this.squash = new Spring1();
    this.tilt = new Spring1();
    this.antenna = new Spring1();
    this.legs = new Spring1();
    this.pose = new Spring1();

    this.hop = 0;
    this.hopV = 0;
    this.spin = 0;
    this.wave = 0;
    this.yawn = 0;
    this.mouthOpen = 0;

    this.lookX = 0;
    this.lookY = 0;
    this.lookTX = 0;
    this.lookTY = 0;
    this.nextGlance = 1.5;
    this.pointerLookUntil = 0;
    this.pointerTargetX = 0;
    this.pointerTargetY = 0;
    this.lastTypingReactAt = -10;
    this.waitingBadge = 0;

    this.blink = 0;
    this.blinkT = -1;
    this.nextBlink = 2.5;

    this.tempMood = Mood.NORMAL;
    this.tempMoodUntil = 0;
    this.sleeping = false;
    this.agentWorking = false;
    this.workStartedAt = 0;
    this.celebratedAt = -10;

    this.trick = Trick.NONE;
    this.trickT = 0;
    this.trickDur = 0;
    this.lastBeat = -1;
    this.wanderTX = 0;
    this.wanderTY = 0;
    this.nextTrickAt = 7;

    this.lastInteraction = 0;
    this.wokeAt = -10;
    this.pokes = 0;
    this.lastPokeAt = -10;
    this.nextFx = 0;

    this.particles = Array.from({ length: MAX_PARTICLES }, () => ({
      life: 0,
      max: 1,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      rot: 0,
      size: 4,
      type: P_SPARKLE,
      variant: 0,
      grav: 0,
      drag: 0,
      spin: 0,
      wobble: 0,
      color: null,
    }));
    this.nextSlot = 0;
    this.onUiChange = null;
  }

  get r() {
    return 24 * this.d;
  }

  minX() {
    return this.r * 1.3;
  }
  maxX() {
    return Math.max(this.minX(), this.boundsW - this.r * 1.3);
  }
  minY() {
    return this.r * 1.9;
  }
  maxY() {
    return Math.max(this.minY(), this.boundsH - this.r * 1.5);
  }

  displayName() {
    if (this.kind === "pack") {
      return this.nickname?.trim() || this.pack?.name || "Picture pet";
    }
    return this.nickname?.trim() || getPetMeta(this.kind).name;
  }

  linesForKind() {
    return PET_LINES_BY_KIND[this.kind] || PET_LINES_BY_KIND.gemmy;
  }

  setPetConfig({ kind, palette, option, nickname, pack, tuning } = {}) {
    if (kind) this.kind = kind;
    if (typeof palette === "number") this.palette = palette;
    if (typeof option === "number") this.option = option;
    if (typeof nickname === "string") this.nickname = nickname;
    if (pack !== undefined) this.pack = pack;
    if (tuning) this.tuning = { ...this.tuning, ...tuning };
  }

  haptic(ms = 10) {
    if (!this.tuning.haptics) return;
    try {
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(ms);
      }
    } catch {}
  }

  notifyUi() {
    if (this.onUiChange) this.onUiChange();
  }

  isStillIdle() {
    const restAfter = this.tuning.restAfterS;
    if (!restAfter || restAfter <= 0) return false;
    return (
      !this.held &&
      this.vx === 0 &&
      this.vy === 0 &&
      Math.abs(this.hop) < 0.5 &&
      this.trick === Trick.NONE &&
      !this.sleeping &&
      !this.agentWorking &&
      this.time - this.lastInteraction > restAfter
    );
  }

  mood() {
    if (this.time < this.tempMoodUntil) return this.tempMood;
    if (this.held) {
      const speed = Math.hypot(this.dragVx, this.dragVy);
      return this.heldTime < 0.9 || speed > 900 * this.d
        ? Mood.SURPRISED
        : Mood.HAPPY;
    }
    if (this.sleeping) return Mood.SLEEP;
    if (this.trick === Trick.DANCE || this.trick === Trick.EAT) return Mood.HAPPY;
    if (this.trick === Trick.SPECIAL) {
      if (this.kind === "mist") {
        return this.trickT < 1.35 ? Mood.HAPPY : Mood.SURPRISED;
      }
      if (this.kind === "frost" && this.option === 0) {
        return this.trickT < 1.55 ? Mood.ANGRY : Mood.HAPPY;
      }
      if (this.kind === "lotl") {
        return this.trickT < 1.65 ? Mood.NORMAL : Mood.HAPPY;
      }
      return this.trickT > 1.2 ? Mood.HAPPY : Mood.NORMAL;
    }
    if (this.agentWorking) return Mood.THINKING;
    return Mood.NORMAL;
  }

  poseTarget(m) {
    if (this.kind === "kitsu") {
      if (m === Mood.HAPPY || m === Mood.LOVE || m === Mood.ANGRY) return 1;
      if (m === Mood.SLEEP) return -1;
      return 0;
    }
    if (this.kind === "mochi") {
      if (this.trick === Trick.SPECIAL) return 1;
      if (m === Mood.ANGRY) return -0.8;
      if (m === Mood.HAPPY || m === Mood.LOVE) return 0.7;
      if (m === Mood.SLEEP) return -0.9;
      return 0;
    }
    if (this.kind === "cinder") {
      return this.held || this.hop < -3 * this.d || Math.hypot(this.vx, this.vy) > 40 ? 1 : 0;
    }
    if (this.kind === "lotl") {
      if (m === Mood.HAPPY || m === Mood.LOVE) return 1;
      if (m === Mood.ANGRY || m === Mood.SURPRISED) return 0.7;
      if (m === Mood.SLEEP) return -0.6;
      return 0;
    }
    return 0;
  }

  trickP() {
    return this.trickDur > 0 ? clamp(this.trickT / this.trickDur, 0, 1) : 0;
  }

  setMood(m, dur) {
    this.tempMood = m;
    this.tempMoodUntil = this.time + dur;
  }

  say(text, dur = 2.4) {
    if (!this.tuning.speech || !text) return;
    this.speechText = text;
    this.speechVisible = true;
    this.speechUntil = this.time + dur * (this.tuning.bubbleTime || 1);
    this.menuOpen = false;
    this.notifyUi();
  }

  sayName() {
    const meta = getPetMeta(this.kind);
    const emoji =
      this.kind === "pack" ? this.pack?.emoji || "🐾" : meta.emoji;
    this.say(`I'm ${this.displayName()}! ${emoji}`, 2.1);
  }

  jump(power) {
    if (this.hop > -4 * this.d) {
      this.hopV = -power * this.d;
    }
  }

  touched() {
    this.lastInteraction = this.time;
    if (this.sleeping) {
      this.sleeping = false;
      this.wokeAt = this.time;
      this.setMood(Mood.SURPRISED, 0.9);
      this.jump(240);
      this.say(pick(SHARED_LINES.wake), 1.8);
    }
  }

  treatY(mouthY) {
    if (this.trick !== Trick.EAT || this.trickT >= 0.7) return null;
    const p = clamp(this.trickT / 0.7, 0, 1);
    return -2.6 * this.r + (mouthY + 2.6 * this.r) * p * p;
  }

  step(dt) {
    this.time += dt;
    this.animT += dt;
    if (this.boundsW <= 0 || this.boundsH <= 0) return;

    if (this.x < 0) {
      this.x = Math.max(this.minX(), this.boundsW - this.r * 1.5);
      this.y = clamp(this.boundsH * 0.22, this.minY(), this.maxY());
      this.prevX = this.x;
      this.prevY = this.y;
      this.lastInteraction = this.time;
      this.nextTrickAt = this.time + 7;
      if (this.greet) {
        this.greet = false;
        this.setMood(Mood.HAPPY, 1.4);
        this.say(pick(this.linesForKind().hello), 2.4);
        this.jump(230);
      }
    }

    let uiChanged = false;
    if (this.speechVisible && this.time > this.speechUntil) {
      this.speechVisible = false;
      uiChanged = true;
    }
    if (this.menuOpen && this.time > this.menuUntil) {
      this.menuOpen = false;
      uiChanged = true;
    }
    if (uiChanged) this.notifyUi();

    this.stepBody(dt);
    this.stepFace(dt);
    this.stepBehaviour(dt);
    this.stepParticles(dt);
  }

  stepBody(dt) {
    if (this.held) {
      this.heldTime += dt;
      const k = Math.min(1, dt * 14);
      this.dragVx += ((this.x - this.prevX) / Math.max(dt, 0.001) - this.dragVx) * k;
      this.dragVy += ((this.y - this.prevY) / Math.max(dt, 0.001) - this.dragVy) * k;
      this.prevX = this.x;
      this.prevY = this.y;

      const sign =
        this.dragVx > 350 * this.d ? 1 : this.dragVx < -350 * this.d ? -1 : 0;
      if (sign !== 0 && sign !== this.lastDragSign) {
        if (this.lastDragSign !== 0) this.shakeFlips += 1;
        this.lastDragSign = sign;
      }
      this.shakeFlips = Math.max(0, this.shakeFlips - dt * 1.2);
      if (this.shakeFlips >= 4) {
        this.setMood(Mood.DIZZY, 2.6);
      }

      this.tilt.step(clamp((this.dragVx / this.d) * 0.05, -32, 32), 160, 9, dt);
      this.legs.step(clamp((this.dragVx / this.d) * 0.08, -45, 45), 120, 6, dt);
      this.antenna.step(clamp((-this.dragVx / this.d) * 0.06, -40, 40), 90, 4, dt);
    } else {
      if (this.trick === Trick.WANDER) {
        const dx = this.wanderTX - this.x;
        const dy = this.wanderTY - this.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 5 * this.d) {
          this.endTrick();
        } else {
          const sp = Math.min(70 * this.d, dist * 1.8);
          const k = Math.min(1, dt * 4);
          this.vx += ((dx / dist) * sp - this.vx) * k;
          this.vy += ((dy / dist) * sp - this.vy) * k;
        }
      } else {
        const f = Math.exp(-2.2 * dt);
        this.vx *= f;
        this.vy *= f;
        if (Math.abs(this.vx) < 3 * this.d && Math.abs(this.vy) < 3 * this.d) {
          this.vx = 0;
          this.vy = 0;
        }
      }

      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.collide(dt);
      this.dragVx = 0;
      this.dragVy = 0;
      this.prevX = this.x;
      this.prevY = this.y;

      const tiltTarget =
        this.trick === Trick.DANCE
          ? Math.sin(this.trickT * 9) * 14
          : clamp((this.vx / this.d) * 0.045, -22, 22);
      this.tilt.step(tiltTarget, 160, 12, dt);
      this.legs.step(0, 150, 10, dt);
      this.antenna.step(
        clamp((-this.vx / this.d) * 0.06, -35, 35) +
          Math.sin(this.animT * 2.1) * 5,
        100,
        5,
        dt
      );
    }

    if (this.hop < 0 || this.hopV !== 0) {
      this.hopV += 980 * this.d * dt;
      this.hop += this.hopV * dt;
      if (this.hop >= 0) {
        if (this.hopV > 120 * this.d) {
          this.squash.vel += Math.min(this.hopV / (100 * this.d), 5);
        }
        this.hop = 0;
        this.hopV = 0;
      }
    }

    this.squash.step(
      this.trick === Trick.SPECIAL && this.kind === "mochi" ? -0.14 : 0,
      200,
      14,
      dt
    );
    this.pose.step(this.poseTarget(this.mood()), 120, 11, dt);
  }

  collide(dt) {
    const lx = this.minX();
    const hx = this.maxX();
    const ly = this.minY();
    const hy = this.maxY();

    if (this.x < lx) {
      if (this.vx < -40 * this.d) {
        this.x = lx;
        this.impact(-this.vx, true);
        this.vx = -this.vx * 0.55;
      } else {
        this.x += (lx - this.x) * Math.min(1, dt * 16);
      }
    } else if (this.x > hx) {
      if (this.vx > 40 * this.d) {
        this.x = hx;
        this.impact(this.vx, true);
        this.vx = -this.vx * 0.55;
      } else {
        this.x += (hx - this.x) * Math.min(1, dt * 16);
      }
    }

    if (this.y < ly) {
      if (this.vy < -40 * this.d) {
        this.y = ly;
        this.impact(-this.vy, false);
        this.vy = -this.vy * 0.55;
      } else {
        this.y += (ly - this.y) * Math.min(1, dt * 16);
      }
    } else if (this.y > hy) {
      if (this.vy > 40 * this.d) {
        this.y = hy;
        this.impact(this.vy, false);
        this.vy = -this.vy * 0.55;
      } else {
        this.y += (hy - this.y) * Math.min(1, dt * 16);
      }
    }
  }

  impact(speed, sideWall) {
    const s = speed / this.d;
    if (s < 120) return;
    this.haptic(8);
    const amt = Math.min(s / 280, 8);
    if (sideWall) this.squash.vel -= amt;
    else this.squash.vel += amt;
    this.antenna.vel += (sideWall ? amt : -amt) * 28;
    if (s > 700) {
      this.burst(P_SPARKLE, 3);
    }
    if (s > 1700) {
      this.setMood(Mood.DIZZY, 2.2);
      if (!this.speechVisible) this.say(pick(SHARED_LINES.ouch), 1.4);
    }
  }

  stepFace(dt) {
    const m = this.mood();
    if (this.held) {
      this.lookTX = clamp(this.dragVx / (500 * this.d), -1, 1);
      this.lookTY = clamp(this.dragVy / (500 * this.d), -1, 1);
    } else if (m === Mood.THINKING) {
      this.lookTX = 0.55 + Math.sin(this.animT * 1.3) * 0.3;
      this.lookTY = -0.85;
    } else if (this.trick === Trick.LOOK_AROUND) {
      this.lookTX = this.trickT < 0.7 ? -1 : this.trickT < 1.5 ? 1 : 0;
      this.lookTY = 0.1;
    } else if (this.trick === Trick.EAT) {
      this.lookTX = 0;
      this.lookTY = this.trickT < 0.7 ? -0.9 : 0.2;
    } else if (this.vx !== 0 || this.vy !== 0) {
      const sp = Math.hypot(this.vx, this.vy);
      this.lookTX = this.vx / sp;
      this.lookTY = (this.vy / sp) * 0.7;
    } else if (this.time < this.pointerLookUntil && !this.sleeping) {
      this.lookTX = this.pointerTargetX;
      this.lookTY = this.pointerTargetY;
    } else if (this.time > this.nextGlance) {
      if (Math.random() < 0.33) {
        this.lookTX = 0;
        this.lookTY = 0.15;
      } else {
        this.lookTX = Math.random() * 1.6 - 0.8;
        this.lookTY = Math.random() - 0.4;
      }
      this.nextGlance = this.time + 1.2 + Math.random() * 2.8;
    }

    const k = Math.min(1, dt * 10);
    this.lookX += (this.lookTX - this.lookX) * k;
    this.lookY += (this.lookTY - this.lookY) * k;

    if (this.blinkT >= 0) {
      this.blinkT += dt;
      const halfBlink = 0.075;
      this.blink = clamp(
        this.blinkT < halfBlink
          ? this.blinkT / halfBlink
          : 1 - (this.blinkT - halfBlink) / halfBlink,
        0,
        1
      );
      if (this.blinkT >= halfBlink * 2) {
        this.blinkT = -1;
        this.blink = 0;
      }
    } else if (this.time > this.nextBlink && !this.sleeping) {
      this.blinkT = 0;
      this.nextBlink =
        this.time + (Math.random() < 0.2 ? 0.3 : 2 + Math.random() * 3.5);
    }
  }

  stepBehaviour(dt) {
    if (this.trick !== Trick.NONE) {
      const prevT = this.trickT;
      this.trickT += dt;
      if (this.trick === Trick.WAVE) {
        this.wave =
          Math.min(1, this.trickT * 5) *
          clamp((this.trickDur - this.trickT) / 0.3, 0, 1);
      } else if (this.trick === Trick.SPIN) {
        const p = clamp(this.trickT / this.trickDur, 0, 1);
        this.spin = 360 * p * p * (3 - 2 * p);
      } else if (this.trick === Trick.DANCE) {
        const beat = Math.floor(this.trickT / 0.42);
        if (beat !== this.lastBeat) {
          this.lastBeat = beat;
          this.jump(160);
          if (beat % 2 === 0) this.burst(P_SPARKLE, 2);
        }
      } else if (this.trick === Trick.HOP) {
        const beat = Math.floor(this.trickT / 0.36);
        if (beat !== this.lastBeat && beat < 3) {
          this.lastBeat = beat;
          this.jump(210);
        }
      } else if (this.trick === Trick.YAWN) {
        this.yawn = Math.sin(clamp(this.trickT / this.trickDur, 0, 1) * PI);
      } else if (this.trick === Trick.EAT) {
        this.stepEat(prevT, this.trickT);
      } else if (this.trick === Trick.SPECIAL) {
        this.stepSpecial(prevT, this.trickT);
      }
      if (this.trick !== Trick.NONE && this.trickT >= this.trickDur) {
        this.endTrick();
      }
    } else if (this.wave > 0) {
      this.wave = Math.max(0, this.wave - dt * 4);
    }

    const idleFor = this.time - this.lastInteraction;
    const sleepAfter = this.tuning.sleepAfterS;
    if (
      !this.held &&
      !this.sleeping &&
      !this.agentWorking &&
      this.trick === Trick.NONE
    ) {
      if (sleepAfter > 0 && idleFor > sleepAfter) {
        this.sleeping = true;
        this.nextFx = this.time + 0.4;
      } else if (this.tuning.activity > 0 && this.time > this.nextTrickAt) {
        const roll = Math.floor(Math.random() * 100);
        let t = this.tuning.wander ? Trick.WANDER : Trick.LOOK_AROUND;
        if (roll < 28) t = this.tuning.wander ? Trick.WANDER : Trick.LOOK_AROUND;
        else if (roll < 44) t = Trick.LOOK_AROUND;
        else if (roll < 56) t = Trick.WAVE;
        else if (roll < 67) t = Trick.HOP;
        else if (roll < 75) t = Trick.SPIN;
        else if (roll < 84) t = Trick.YAWN;
        else if (roll < 93) t = Trick.SPECIAL;
        else t = Trick.DANCE;
        this.startTrick(t);
        const mult =
          this.tuning.activity === 1 ? 2.0 : this.tuning.activity === 3 ? 0.5 : 1.0;
        this.nextTrickAt = this.time + (14 + Math.random() * 18) * mult;
      }
    }

    if (this.time > this.nextFx) {
      if (this.sleeping) {
        this.spawn(P_Z, this.x + this.r * 0.55, this.y - this.r * 1.1);
        this.nextFx = this.time + 1.15;
      } else if (this.agentWorking && !this.held) {
        this.stepWorkFx();
        this.nextFx = this.time + 0.72;
      }
    }
  }

  stepSpecial(prev, t) {
    if (this.kind === "gemmy") {
      if (crossed(prev, t, 0.35)) {
        for (let i = 0; i < 8; i++) {
          const a = (i * PI) / 4;
          this.fx(
            FX_GLINT,
            this.x,
            this.y - this.r * 1.7 + this.hop,
            Math.cos(a) * 170,
            Math.sin(a) * 170,
            0.8,
            5,
            0,
            2.5,
            240
          );
        }
      }
      if (crossed(prev, t, 0.9)) this.burst(P_SPARKLE, 6);
    } else if (this.kind === "kitsu") {
      if (crossed(prev, t, 0.25) || crossed(prev, t, 0.85)) {
        this.fxBurst(FX_WISP, 6, this.x, this.y + this.hop, 160, 0.85, 5.5);
      }
    } else if (this.kind === "frost") {
      if (this.option === 0) {
        if (crossed(prev, t, 0.3) || crossed(prev, t, 0.8) || crossed(prev, t, 1.3)) {
          this.squash.vel += 4;
          this.fxBurst(FX_WOOD, 4, this.x + this.r * 0.8, this.y + 0.5 * this.r, 150, 0.75, 4);
          this.fxBurst(FX_SNOW, 3, this.x + this.r * 0.6, this.y, 120, 0.9, 3.8);
        }
      } else {
        if (crossed(prev, t, 0.35) || crossed(prev, t, 0.95)) {
          this.jump(210);
          this.fxBurst(FX_SNOW, 6, this.x, this.y + 0.8 * this.r, 160, 0.95, 4);
        }
      }
    } else if (this.kind === "mochi") {
      if (crossed(prev, t, 1.15)) {
        this.burst(P_HEART, 3);
        this.fxBurst(FX_NOTE, 3, this.x, this.y - this.r * 0.8, 90, 1.1, 5);
      }
    } else if (this.kind === "cinder") {
      if (t > 0.35 && t < 1.35 && Math.floor(prev * 16) !== Math.floor(t * 16)) {
        const dir = this.x > this.boundsW * 0.5 ? -1 : 1;
        this.fx(
          FX_FIRE,
          this.x + dir * this.r * 0.65,
          this.y + this.r * 0.2,
          dir * (180 + Math.random() * 110),
          (Math.random() - 0.5) * 65,
          0.45,
          6.5,
          -40,
          1.5
        );
      }
      if (crossed(prev, t, 1.45)) {
        this.fxBurst(FX_SMOKE, 4, this.x, this.y - 0.3 * this.r, 85, 0.9, 5);
      }
    } else if (this.kind === "mist") {
      if (crossed(prev, t, 0.3) || crossed(prev, t, 0.7) || crossed(prev, t, 1.1)) {
        this.fxBurst(FX_WISP, 3, this.x, this.y, 70, 0.9, 5);
      }
      if (crossed(prev, t, 1.38)) {
        this.say(this.linesForKind().special2 || "Boo! 👻", 1.4);
        this.jump(210);
        this.fxBurst(FX_WISP, 6, this.x, this.y, 170, 0.8, 5);
      }
    } else if (this.kind === "lotl") {
      this.mouthOpen = t >= 0.2 && t <= 1.65 ? 0.35 : 0;
      if (crossed(prev, t, 1.65)) {
        this.fxBurst(FX_BUBBLE, 8, this.x, this.y - this.r * 0.1, 150, 0.95, 5.2);
        this.say(this.linesForKind().special2 || "Pop! 💥", 1.2);
        this.jump(180);
      }
    } else {
      if (crossed(prev, t, 1.55)) {
        this.jump(220);
        this.fxBurst(FX_BOLT, 4, this.x, this.y - this.r, 170, 0.7, 5);
      }
    }
  }

  stepWorkFx() {
    if (!this.tuning.effects) return;
    if (this.kind === "kitsu") {
      const a = Math.random() * 2 * PI;
      this.fx(
        FX_WISP,
        this.x + Math.cos(a) * this.r * 1.1,
        this.y + Math.sin(a) * this.r * 0.7,
        (Math.random() - 0.5) * 25,
        -35,
        1.3,
        4.5
      );
    } else if (this.kind === "frost") {
      this.fx(
        FX_SNOW,
        this.x + (Math.random() - 0.5) * this.r * 1.4,
        this.y - this.r * 1.5,
        (Math.random() - 0.5) * 20,
        28,
        1.6,
        3.5
      );
    } else if (this.kind === "cinder") {
      this.fx(
        FX_SMOKE,
        this.x + (Math.random() - 0.5) * this.r * 0.5,
        this.y - this.r * 0.9,
        (Math.random() - 0.5) * 22,
        -32,
        1.2,
        4.5
      );
    } else if (this.kind === "mist") {
      this.fx(
        FX_WISP,
        this.x + (Math.random() - 0.5) * this.r * 1.3,
        this.y - this.r * 0.5,
        (Math.random() - 0.5) * 18,
        -28,
        1.4,
        4.5
      );
    } else if (this.kind === "lotl") {
      this.fx(
        FX_BUBBLE,
        this.x + (Math.random() - 0.5) * this.r * 0.8,
        this.y - this.r * 1.1,
        (Math.random() - 0.5) * 18,
        -40,
        1.3,
        4.2
      );
    } else if (this.kind === "mochi") {
      this.burst(P_SPARKLE, 1);
    } else if (this.kind === "gemmy") {
      this.fx(
        FX_GLINT,
        this.x,
        this.y - this.r * 1.7,
        (Math.random() - 0.5) * 40,
        -40,
        1.1,
        3.5,
        0,
        2
      );
    } else {
      this.fx(
        FX_PIXEL,
        this.x + (Math.random() - 0.5) * this.r * 0.6,
        this.y - this.r * 1.5,
        (Math.random() - 0.5) * 30,
        -38,
        1.3,
        3.2
      );
    }
  }

  stepEat(prev, t) {
    if (t < 0.7) {
      this.mouthOpen = clamp((t - 0.25) / 0.35, 0, 1);
    } else if (t < 1.7) {
      this.mouthOpen = Math.abs(Math.sin((t - 0.7) * 13)) * 0.55;
    } else {
      this.mouthOpen = 0;
    }
    if (prev < 0.7 && t >= 0.7) {
      this.squash.vel += 5;
      this.fxBurst(FX_PIXEL, 5, this.x, this.y + this.hop, 110, 0.5, 2.6);
    }
    if (prev < 1.75 && t >= 1.75) {
      this.setMood(Mood.LOVE, 1.3);
      this.jump(200);
      this.burst(P_HEART, 4);
      this.say(this.linesForKind().eat || SHARED_LINES.yum, 1.8);
    }
  }

  stepParticles(dt) {
    const damp = Math.exp(-3 * dt);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.type === P_SPARKLE) {
        p.vx *= damp;
        p.vy *= damp;
        p.rot += 200 * dt;
      } else if (p.type === P_FX) {
        p.vy += p.grav * dt;
        if (p.drag > 0) {
          const f = Math.exp(-p.drag * dt);
          p.vx *= f;
          p.vy *= f;
        }
        p.rot += p.spin * dt;
        if (p.wobble !== 0) {
          p.x += Math.sin((p.max - p.life) * 6 + i) * p.wobble * dt;
        }
      } else {
        p.x += Math.sin((p.max - p.life) * 5 + i) * 14 * this.d * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  slot() {
    const p = this.particles[this.nextSlot];
    this.nextSlot = (this.nextSlot + 1) % MAX_PARTICLES;
    return p;
  }

  spawn(type, px, py) {
    if (!this.tuning.effects && type !== P_Z) return;
    const p = this.slot();
    p.type = type;
    p.variant = 0;
    p.x = px;
    p.y = py;
    p.grav = 0;
    p.drag = 0;
    p.spin = 0;
    p.wobble = 0;

    if (type === P_HEART) {
      p.vx = (Math.random() - 0.5) * 70 * this.d;
      p.vy = -(60 + Math.random() * 50) * this.d;
      p.life = 1.2 + Math.random() * 0.4;
      p.size = (6 + Math.random() * 3) * this.d;
      p.rot = (Math.random() - 0.5) * 30;
    } else if (type === P_SPARKLE) {
      const a = Math.random() * 2 * PI;
      const sp = (90 + Math.random() * 140) * this.d;
      p.vx = Math.cos(a) * sp;
      p.vy = Math.sin(a) * sp;
      p.life = 0.5 + Math.random() * 0.3;
      p.size = (4.5 + Math.random() * 3) * this.d;
      p.rot = Math.random() * 90;
    } else {
      p.vx = 14 * this.d;
      p.vy = -24 * this.d;
      p.life = 2.4;
      p.size = 5 * this.d;
      p.rot = -12;
    }
    p.max = p.life;
  }

  fx(variant, px, py, vx, vy, life, size, gravity = 0, drag = 0, spin = 0, rot = 0) {
    if (!this.tuning.effects) return;
    const p = this.slot();
    p.type = P_FX;
    p.variant = variant;
    p.x = px;
    p.y = py;
    p.vx = vx * this.d;
    p.vy = vy * this.d;
    p.life = life;
    p.max = life;
    p.size = size * this.d;
    p.grav = gravity * this.d;
    p.drag = drag;
    p.spin = spin;
    p.wobble = variant === FX_WISP || variant === FX_SNOW ? 16 * this.d : 0;
    p.rot = rot;
  }

  fxBurst(variant, n, px, py, speed, life, size) {
    if (!this.tuning.effects) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 2 * PI;
      const sp = speed * (0.6 + Math.random() * 0.8);
      this.fx(
        variant,
        px,
        py,
        Math.cos(a) * sp,
        Math.sin(a) * sp,
        life * (0.8 + Math.random() * 0.4),
        size * (0.75 + Math.random() * 0.5),
        0,
        2.2,
        (Math.random() - 0.5) * 360,
        Math.random() * 360
      );
    }
  }

  burst(type, n) {
    if (!this.tuning.effects && type !== P_Z) return;
    for (let i = 0; i < n; i++) {
      this.spawn(
        type,
        this.x + (Math.random() - 0.5) * this.r,
        this.y - this.r * 0.6 + this.hop
      );
    }
  }

  startTrick(t) {
    this.trick = t;
    this.trickT = 0;
    this.lastBeat = -1;
    this.spin = 0;
    this.mouthOpen = 0;
    const specialDur =
      this.kind === "lotl"
        ? 2.3
        : this.kind === "mist"
        ? 2.2
        : this.kind === "gemmy"
        ? 1.6
        : 2.0;
    const durs = {
      [Trick.WANDER]: 7,
      [Trick.WAVE]: 1.8,
      [Trick.HOP]: 1.2,
      [Trick.SPIN]: 0.75,
      [Trick.DANCE]: 3.4,
      [Trick.LOOK_AROUND]: 2.2,
      [Trick.YAWN]: 1.8,
      [Trick.EAT]: 2.1,
      [Trick.SPECIAL]: specialDur,
      [Trick.NONE]: 0,
    };
    this.trickDur = durs[t] || 1.5;

    const lines = this.linesForKind();
    if (t === Trick.WANDER) {
      const ang = Math.random() * 2 * PI;
      const dist = (80 + Math.random() * 140) * this.d;
      this.wanderTX = clamp(this.x + Math.cos(ang) * dist, this.minX(), this.maxX());
      this.wanderTY = clamp(this.y + Math.sin(ang) * dist, this.minY(), this.maxY());
    } else if (t === Trick.WAVE && !this.speechVisible && Math.random() < 0.5) {
      this.say(pick(lines.hello), 1.8);
    } else if (t === Trick.YAWN && !this.speechVisible) {
      this.say("*yawn* 🥱", 1.6);
    } else if (t === Trick.SPECIAL) {
      const specLine =
        this.kind === "frost" && this.option === 1
          ? lines.specialNoAxe
          : lines.special;
      this.say(specLine, 1.8);
      if (this.kind === "gemmy" || this.kind === "kitsu") this.jump(210);
    }
  }

  endTrick() {
    this.trick = Trick.NONE;
    this.trickT = 0;
    this.spin = 0;
    this.yawn = 0;
    this.mouthOpen = 0;
    this.lastBeat = -1;
  }

  setPointerTarget(px, py) {
    if (this.sleeping || this.held || this.x < 0) return;
    const dx = px - this.x;
    const dy = py - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 460) return;
    const norm = Math.max(40, dist);
    this.pointerTargetX = clamp(dx / norm, -1, 1);
    this.pointerTargetY = clamp(dy / norm, -1, 1);
    this.pointerLookUntil = this.time + 0.9;
  }

  onUserTyping() {
    this.lastInteraction = this.time;
    if (this.sleeping) {
      this.sleeping = false;
      this.wokeAt = this.time;
      this.setMood(Mood.SURPRISED, 0.8);
      this.jump(160);
    }
    this.pointerTargetX = -0.35;
    this.pointerTargetY = 0.75;
    this.pointerLookUntil = this.time + 1.4;
    if (
      this.time - this.lastTypingReactAt > 18 &&
      !this.speechVisible &&
      !this.menuOpen &&
      Math.random() < 0.35
    ) {
      this.lastTypingReactAt = this.time;
      this.say(pick(["Listening closely… 👀", "Typing something cool? ✨"]), 1.8);
    }
  }

  onPromptPicked() {
    this.touched();
    this.setMood(Mood.HAPPY, 1.5);
    this.jump(210);
    this.burst(P_SPARKLE, 4);
    if (!this.menuOpen) this.say(pick(["Ooh, great prompt! ✨", "Let's explore that! 🚀"]), 2.0);
  }

  onThemeChanged() {
    this.touched();
    this.setMood(Mood.LOVE, 1.4);
    this.jump(180);
    this.burst(P_HEART, 3);
    if (!this.menuOpen) this.say(pick(["Ooh, fresh look! 🎨", "Love this palette! 💜"]), 1.8);
  }

  setAgentWorking(working, failed = false) {
    if (!this.tuning.agentReact) {
      this.agentWorking = false;
      return;
    }
    if (working === this.agentWorking) return;
    this.agentWorking = working;
    this.lastInteraction = this.time;
    if (working) {
      this.workStartedAt = this.time;
      this.sleeping = false;
      if (this.trick === Trick.WANDER || this.trick === Trick.YAWN) this.endTrick();
      if (!this.menuOpen) {
        this.say(pick(this.linesForKind().work), 1.8);
      }
    } else if (failed) {
      this.onChatFailed();
    } else if (
      this.time - this.workStartedAt > 0.6 &&
      this.time - this.celebratedAt >= 3
    ) {
      this.celebrate();
    }
  }

  onChatFailed() {
    this.touched();
    this.setMood(Mood.DIZZY, 2.2);
    this.tilt.vel += 260;
    if (!this.menuOpen) this.say(pick(["Uh oh! Hit a snag… 💫", "Something went wrong!"]), 2.4);
  }

  setWaiting(n) {
    this.waitingBadge = Math.max(0, n | 0);
  }

  keepMenuOpen(seconds = 8) {
    if (this.menuOpen) {
      this.menuUntil = Math.max(this.menuUntil, this.time + seconds);
    }
  }

  toggleThinking() {
    const was = this.agentWorking;
    this.agentWorking = !was;
    this.lastInteraction = this.time;
    if (!was) {
      this.workStartedAt = this.time;
      this.sleeping = false;
      this.say(pick(this.linesForKind().work), 1.8);
    } else {
      this.celebrate();
    }
    this.notifyUi();
    return this.agentWorking;
  }

  waveHello() {
    this.touched();
    this.startTrick(Trick.WAVE);
    this.say(pick(this.linesForKind().hello), 1.8);
  }

  dizzy() {
    this.touched();
    this.setMood(Mood.DIZZY, 2.6);
    this.tilt.vel += 400;
    this.say(pick(SHARED_LINES.dizzy), 2);
  }

  remote(action) {
    switch (action) {
      case "wave":
        this.waveHello();
        break;
      case "tap":
        this.onPress();
        this.onTap();
        break;
      case "special":
        this.special();
        break;
      case "treat":
        this.treat();
        break;
      case "think":
        this.toggleThinking();
        break;
      case "celebrate":
        this.celebrate();
        break;
      case "dance":
        this.dance();
        break;
      case "spin":
        this.onDoubleTap();
        break;
      case "nap":
        this.nap();
        break;
      case "dizzy":
        this.dizzy();
        break;
      case "angry":
        this.angry();
        break;
      default:
        break;
    }
  }

  celebrate() {
    this.celebratedAt = this.time;
    this.touched();
    this.haptic(14);
    this.setMood(Mood.HAPPY, 2);
    this.jump(300);
    this.burst(P_SPARKLE, 8);
    if (this.kind === "kitsu") {
      this.fxBurst(FX_WISP, 8, this.x, this.y - this.r * 0.3, 180, 0.9, 5);
    } else if (this.kind === "frost") {
      this.fxBurst(FX_SNOW, 8, this.x, this.y - this.r * 0.4, 170, 1.0, 4.2);
    } else if (this.kind === "cinder") {
      this.fxBurst(FX_FIRE, 6, this.x, this.y - this.r * 0.4, 170, 0.85, 5.5);
    } else if (this.kind === "mist") {
      this.fxBurst(FX_WISP, 8, this.x, this.y - this.r * 0.3, 160, 1.0, 5);
    } else if (this.kind === "lotl") {
      this.fxBurst(FX_BUBBLE, 8, this.x, this.y - this.r * 0.3, 160, 1.0, 5);
    } else if (this.kind === "mochi") {
      this.fxBurst(FX_NOTE, 6, this.x, this.y - this.r * 0.4, 150, 0.9, 5);
    } else {
      this.fxBurst(FX_BOLT, 5, this.x, this.y - this.r * 0.4, 180, 0.8, 5.5);
      this.fxBurst(FX_PIXEL, 6, this.x, this.y - this.r * 0.4, 150, 0.8, 3);
    }
    if (!this.menuOpen) this.say(pick(SHARED_LINES.done), 2.2);
  }

  onPress() {
    this.touched();
    this.haptic(8);
    this.squash.vel += 3.5;
    this.lookTX = 0;
    this.lookTY = 0.2;
    this.nextGlance = this.time + 1.5;
  }

  onTap() {
    if (this.menuOpen) {
      this.menuOpen = false;
      this.notifyUi();
      return;
    }
    if (this.time - this.wokeAt < 1) return;
    this.haptic(10);
    this.pokes = this.time - this.lastPokeAt < 1.3 ? this.pokes + 1 : 1;
    this.lastPokeAt = this.time;
    if (this.pokes >= 5) {
      this.pokes = 0;
      this.angry();
      return;
    }
    const r = Math.floor(Math.random() * 5);
    const tapLines = this.linesForKind().tap || [this.displayName()];
    if (r === 0) {
      this.setMood(Mood.HAPPY, 1.4);
      this.jump(260);
      this.burst(P_HEART, 3);
    } else if (r === 1 || r === 2) {
      this.setMood(Mood.HAPPY, 1.6);
      this.jump(200);
      this.say(pick(tapLines), 2.2);
    } else if (r === 3) {
      this.setMood(Mood.SURPRISED, 0.8);
      this.squash.vel -= 6;
      this.say("Boop! 👉", 1.4);
    } else {
      this.setMood(Mood.LOVE, 1.4);
      this.burst(P_HEART, 5);
    }
  }

  angry() {
    this.touched();
    this.haptic(18);
    this.setMood(Mood.ANGRY, 2.4);
    this.say(pick(SHARED_LINES.angry), 2.2);
    this.tilt.vel += 260;
    this.squash.vel -= 4;
    this.fxBurst(
      this.kind === "cinder" ? FX_SMOKE : FX_BOLT,
      3,
      this.x,
      this.y - this.r * 1.2,
      120,
      0.6,
      4.5
    );
  }

  onDoubleTap() {
    this.touched();
    this.haptic(12);
    this.menuOpen = false;
    this.startTrick(Trick.SPIN);
    this.burst(P_SPARKLE, 8);
    this.say("Wheee! ✨", 1.4);
  }

  onLongPress() {
    this.touched();
    this.haptic(16);
    this.speechVisible = false;
    this.menuOpen = true;
    this.menuUntil = this.time + 7;
    this.setMood(Mood.LOVE, 1.2);
    this.burst(P_HEART, 2);
    this.notifyUi();
  }

  onDragStart() {
    this.touched();
    this.haptic(10);
    this.held = true;
    this.heldTime = 0;
    this.vx = 0;
    this.vy = 0;
    if (this.trick !== Trick.NONE) this.endTrick();
    if (this.menuOpen) {
      this.menuOpen = false;
      this.notifyUi();
    }
    this.shakeFlips = 0;
    this.lastDragSign = 0;
    this.prevX = this.x;
    this.prevY = this.y;
    this.dragVx = 0;
    this.dragVy = 0;
    if (Math.random() < 0.33) this.say(pick(SHARED_LINES.grab), 1.6);
  }

  onDrag(dx, dy) {
    if (!this.held) return;
    this.x = clamp(this.x + dx, this.minX(), this.maxX());
    this.y = clamp(this.y + dy, this.minY(), this.maxY());
    this.lastInteraction = this.time;
  }

  onDragEnd(velX, velY) {
    if (!this.held) return;
    this.held = false;
    this.lastInteraction = this.time;
    const maxV = 4200 * this.d;
    this.vx = clamp(velX, -maxV, maxV);
    this.vy = clamp(velY, -maxV, maxV);
    const speed = Math.hypot(this.vx, this.vy) / this.d;

    if (this.time < this.tempMoodUntil && this.tempMood === Mood.DIZZY) {
      this.say(pick(SHARED_LINES.dizzy), 2);
    } else if (speed > 1400) {
      this.say(pick(SHARED_LINES.fling), 1.4);
    } else if (speed < 150) {
      this.vx = 0;
      this.vy = 0;
      this.squash.vel += 5;
      this.setMood(Mood.HAPPY, 0.7);
    }
    this.shakeFlips = 0;
    this.lastDragSign = 0;
  }

  dance() {
    this.touched();
    this.startTrick(Trick.DANCE);
    this.say(SHARED_LINES.dance, 1.8);
  }

  special() {
    this.touched();
    this.menuOpen = false;
    this.startTrick(Trick.SPECIAL);
    this.notifyUi();
  }

  treat() {
    this.touched();
    this.menuOpen = false;
    this.startTrick(Trick.EAT);
    this.notifyUi();
  }

  nap() {
    this.menuOpen = false;
    this.endTrick();
    this.sleeping = true;
    this.nextFx = this.time + 0.4;
    this.lastInteraction = this.time;
    this.say(SHARED_LINES.nap, 1.6);
  }

  hide() {
    this.touched();
    this.startTrick(Trick.WAVE);
    this.say(SHARED_LINES.bye, 1.2);
    this.hideRequested = true;
    this.notifyUi();
  }
}

export const PetSim = BeepSim;
