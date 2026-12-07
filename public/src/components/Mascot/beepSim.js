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

const MAX_PARTICLES = 48;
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
    name: "Mint",
    shell: ["#E6FFF0", "#B8EFCF", "#7FD6A6"],
    ink: "#23533B",
    screen: "#0F2A1C",
    glow: "#9DFF7A",
    led: "#FFB347",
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

const LINES = {
  hello: [
    "Beep boop! Hello, human 🤖",
    "Hey there! 😊",
    "Hello, friend! ✨",
    "Let's build something cool 🚀",
  ],
  tap: [
    "Input received ✅",
    "Calculating cuteness… 100% 📈",
    "My circuits tingle ⚡",
    "01001000 01101001! 👋",
    "Have you tried turning it off and on? 🔌",
    "I'm Beep! 🤖",
  ],
  special: "Scanning… all systems great ✅",
  eat: ["Battery charged! 🔋", "Yum! 😋"],
  work: ["Processing… ⚙️", "On it! 🛠️", "Thinking… 🤔", "Agent is cooking 🍳"],
  grab: ["Woah! 😲", "Where are we going?", "Up we go! 🎈", "Careful with me!"],
  fling: ["Wheeee! 🚀", "Yaaay! 🎢", "Woohoo!"],
  ouch: ["Ouch! 💫", "Oof!", "Bonk! 🤕"],
  dizzy: ["Woah… dizzy… 😵‍💫", "The room is spinning… 💫"],
  angry: ["Hey! Stop poking! 😤", "Grr… that's enough! 😠"],
  wake: ["Huh?! I'm awake! 😳", "Five more minutes… 😪", "Wha— oh, hi! 👀"],
  done: ["Done! ✨", "Ta-da! 🎉", "All finished! 🙌"],
  failed: ["Uh oh! Hit a snag… 💫", "Something went wrong! 😵‍💫"],
  promptPicked: ["Ooh, great prompt! ✨", "Ready when you are! ⚡", "Let's explore that! 🚀"],
  themeChanged: ["Ooh, fresh look! 🎨", "Looking sleek! ✨", "Love this palette! 💜"],
  typing: ["Listening closely… 👀", "Ooh, typing something cool? ✨"],
  dance: "Let's dance! 💃",
  nap: "Nap time… 😴",
  bye: "Bye bye! 👋",
};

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

  notifyUi() {
    if (this.onUiChange) this.onUiChange();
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
      return this.trickT > 1.55 ? Mood.HAPPY : Mood.NORMAL;
    }
    if (this.agentWorking) return Mood.THINKING;
    return Mood.NORMAL;
  }

  trickP() {
    return this.trickDur > 0 ? clamp(this.trickT / this.trickDur, 0, 1) : 0;
  }

  setMood(m, dur) {
    this.tempMood = m;
    this.tempMoodUntil = this.time + dur;
  }

  say(text, dur = 2.4) {
    this.speechText = text;
    this.speechVisible = true;
    this.speechUntil = this.time + dur;
    this.menuOpen = false;
    this.notifyUi();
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
      this.say(pick(LINES.wake), 1.8);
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
        this.say(LINES.hello[0], 2.4);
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
      this.tilt.step(tiltTarget, 140, 10, dt);
      this.legs.step(0, 90, 5, dt);
      this.antenna.step(clamp((-this.vx / this.d) * 0.06, -35, 35), 90, 4, dt);
    }

    this.squash.step(0, 320, 13, dt);

    if (this.hop < 0 || this.hopV !== 0) {
      this.hopV += 2200 * this.d * dt;
      this.hop += this.hopV * dt;
      if (this.hop >= 0) {
        if (this.hopV > 150 * this.d) {
          this.squash.vel += Math.min(this.hopV / this.d / 110, 5);
        }
        this.hop = 0;
        this.hopV = 0;
      }
    }
  }

  collide(dt = 0.016) {
    const lx = this.minX();
    const hx = this.maxX();
    const ly = this.minY();
    const hy = this.maxY();

    if (this.x < lx) {
      this.x = lx;
      if (this.vx < 0) {
        this.impact(-this.vx, true);
        this.vx = -this.vx * 0.55;
      }
    } else if (this.x > hx) {
      this.x = hx;
      if (this.vx > 0) {
        this.impact(this.vx, true);
        this.vx = -this.vx * 0.55;
      }
    }

    if (this.y < ly) {
      if (this.vy < -40 * this.d) {
        this.y = ly;
        this.impact(-this.vy, false);
        this.vy = -this.vy * 0.55;
      } else {
        // Smooth ease into safe bounds instead of abrupt snap
        this.y += (ly - this.y) * Math.min(1, dt * 16);
      }
    } else if (this.y > hy) {
      if (this.vy > 40 * this.d) {
        this.y = hy;
        this.impact(this.vy, false);
        this.vy = -this.vy * 0.55;
      } else {
        // Smooth ease above keyboard/dock instead of sudden jump
        this.y += (hy - this.y) * Math.min(1, dt * 16);
      }
    }
  }

  impact(speed, sideWall) {
    const s = speed / this.d;
    if (s < 120) return;
    const amt = Math.min(s / 280, 8);
    if (sideWall) this.squash.vel -= amt;
    else this.squash.vel += amt;
    this.antenna.vel += (sideWall ? amt : -amt) * 28;
    if (s > 700) {
      this.burst(P_SPARKLE, 3);
    }
    if (s > 1700) {
      this.setMood(Mood.DIZZY, 2.2);
      if (!this.speechVisible) this.say(pick(LINES.ouch), 1.4);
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
        this.time +
        (Math.random() < 0.2 ? 0.3 : 2 + Math.random() * 3.5);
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
        if (crossed(prevT, this.trickT, 1.55)) {
          this.jump(220);
          this.fxBurst(FX_BOLT, 4, this.x, this.y - this.r, 170, 0.7, 5);
        }
      }
      if (this.trick !== Trick.NONE && this.trickT >= this.trickDur) {
        this.endTrick();
      }
    } else if (this.wave > 0) {
      this.wave = Math.max(0, this.wave - dt * 4);
    }

    const idleFor = this.time - this.lastInteraction;
    if (
      !this.held &&
      !this.sleeping &&
      !this.agentWorking &&
      this.trick === Trick.NONE
    ) {
      if (idleFor > 50) {
        this.sleeping = true;
        this.nextFx = this.time + 0.4;
      } else if (this.time > this.nextTrickAt) {
        const roll = Math.floor(Math.random() * 100);
        let t = Trick.WANDER;
        if (roll < 28) t = Trick.WANDER;
        else if (roll < 44) t = Trick.LOOK_AROUND;
        else if (roll < 56) t = Trick.WAVE;
        else if (roll < 67) t = Trick.HOP;
        else if (roll < 75) t = Trick.SPIN;
        else if (roll < 84) t = Trick.YAWN;
        else if (roll < 93) t = Trick.SPECIAL;
        else t = Trick.DANCE;
        this.startTrick(t);
        this.nextTrickAt = this.time + 16 + Math.random() * 20;
      }
    }

    if (this.time > this.nextFx) {
      if (this.sleeping) {
        this.spawn(P_Z, this.x + this.r * 0.55, this.y - this.r * 1.1);
        this.nextFx = this.time + 1.15;
      } else if (this.agentWorking && !this.held) {
        this.fx(
          FX_PIXEL,
          this.x + (Math.random() - 0.5) * this.r * 0.6,
          this.y - this.r * 1.5,
          (Math.random() - 0.5) * 30,
          -38,
          1.3,
          3.2
        );
        this.nextFx = this.time + 0.75;
      }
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
      this.say(pick(LINES.eat), 1.8);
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
    p.wobble = 0;
    p.rot = rot;
  }

  fxBurst(variant, n, px, py, speed, life, size) {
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
    const durs = {
      [Trick.WANDER]: 7,
      [Trick.WAVE]: 1.8,
      [Trick.HOP]: 1.2,
      [Trick.SPIN]: 0.75,
      [Trick.DANCE]: 3.4,
      [Trick.LOOK_AROUND]: 2.2,
      [Trick.YAWN]: 1.8,
      [Trick.EAT]: 2.1,
      [Trick.SPECIAL]: 2.1,
      [Trick.NONE]: 0,
    };
    this.trickDur = durs[t] || 1.5;

    const loY = this.minY();
    const hiY = this.maxY();
    if (t === Trick.WANDER) {
      const ang = Math.random() * 2 * PI;
      const dist = (80 + Math.random() * 140) * this.d;
      this.wanderTX = clamp(this.x + Math.cos(ang) * dist, this.minX(), this.maxX());
      this.wanderTY = clamp(this.y + Math.sin(ang) * dist, loY, hiY);
    } else if (t === Trick.WAVE && !this.speechVisible && Math.random() < 0.5) {
      this.say(pick(LINES.hello), 1.8);
    } else if (t === Trick.YAWN && !this.speechVisible) {
      this.say("*yawn* 🥱", 1.6);
    } else if (t === Trick.SPECIAL) {
      this.say(LINES.special, 1.8);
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

  // ---- external & user interactions ----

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
    if (this.time - this.lastTypingReactAt > 18 && !this.speechVisible && !this.menuOpen && Math.random() < 0.35) {
      this.lastTypingReactAt = this.time;
      this.say(pick(LINES.typing), 1.8);
    }
  }

  onPromptPicked() {
    this.touched();
    this.setMood(Mood.HAPPY, 1.5);
    this.jump(210);
    this.burst(P_SPARKLE, 4);
    if (!this.menuOpen) this.say(pick(LINES.promptPicked), 2.0);
  }

  onThemeChanged() {
    this.touched();
    this.setMood(Mood.LOVE, 1.4);
    this.jump(180);
    this.burst(P_HEART, 3);
    if (!this.menuOpen) this.say(pick(LINES.themeChanged), 1.8);
  }

  setAgentWorking(working, failed = false) {
    if (working === this.agentWorking) return;
    this.agentWorking = working;
    this.lastInteraction = this.time;
    if (working) {
      this.workStartedAt = this.time;
      this.sleeping = false;
      if (this.trick === Trick.WANDER || this.trick === Trick.YAWN) this.endTrick();
      if (!this.menuOpen) {
        this.say(pick(LINES.work), 1.8);
      }
    } else if (failed) {
      this.onChatFailed();
    } else if (this.time - this.workStartedAt > 0.6 && this.time - this.celebratedAt >= 3) {
      this.celebrate();
    }
  }

  onChatFailed() {
    this.touched();
    this.setMood(Mood.DIZZY, 2.2);
    this.tilt.vel += 260;
    if (!this.menuOpen) this.say(pick(LINES.failed), 2.4);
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
      this.say(pick(LINES.work), 1.8);
    } else {
      this.celebrate();
    }
    this.notifyUi();
    return this.agentWorking;
  }

  waveHello() {
    this.touched();
    this.startTrick(Trick.WAVE);
    this.say(pick(LINES.hello), 1.8);
  }

  dizzy() {
    this.touched();
    this.setMood(Mood.DIZZY, 2.6);
    this.tilt.vel += 400;
    this.say(pick(LINES.dizzy), 2);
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
    this.setMood(Mood.HAPPY, 2);
    this.jump(300);
    this.burst(P_SPARKLE, 8);
    this.fxBurst(FX_BOLT, 5, this.x, this.y - this.r * 0.4, 180, 0.8, 5.5);
    this.fxBurst(FX_PIXEL, 6, this.x, this.y - this.r * 0.4, 150, 0.8, 3);
    if (!this.menuOpen) this.say(pick(LINES.done), 2.2);
  }

  onPress() {
    this.touched();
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
    this.pokes = this.time - this.lastPokeAt < 1.3 ? this.pokes + 1 : 1;
    this.lastPokeAt = this.time;
    if (this.pokes >= 5) {
      this.pokes = 0;
      this.angry();
      return;
    }
    const r = Math.floor(Math.random() * 5);
    if (r === 0) {
      this.setMood(Mood.HAPPY, 1.4);
      this.jump(260);
      this.burst(P_HEART, 3);
    } else if (r === 1 || r === 2) {
      this.setMood(Mood.HAPPY, 1.6);
      this.jump(200);
      this.say(pick(LINES.tap), 2.2);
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
    this.setMood(Mood.ANGRY, 2.4);
    this.say(pick(LINES.angry), 2.2);
    this.tilt.vel += 260;
    this.squash.vel -= 4;
    this.fxBurst(FX_BOLT, 3, this.x, this.y - this.r * 1.2, 120, 0.6, 4.5);
  }

  onDoubleTap() {
    this.touched();
    this.menuOpen = false;
    this.startTrick(Trick.SPIN);
    this.burst(P_SPARKLE, 8);
    this.say("Wheee! ✨", 1.4);
  }

  onLongPress() {
    this.touched();
    this.speechVisible = false;
    this.menuOpen = true;
    this.menuUntil = this.time + 7;
    this.setMood(Mood.LOVE, 1.2);
    this.burst(P_HEART, 2);
    this.notifyUi();
  }

  onDragStart() {
    this.touched();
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
    if (Math.random() < 0.33) this.say(pick(LINES.grab), 1.6);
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
      this.say(pick(LINES.dizzy), 2);
    } else if (speed > 1400) {
      this.say(pick(LINES.fling), 1.4);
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
    this.say(LINES.dance, 1.8);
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
    this.say(LINES.nap, 1.6);
  }

  hide() {
    this.touched();
    this.startTrick(Trick.WAVE);
    this.say(LINES.bye, 1.2);
    this.hideRequested = true;
    this.notifyUi();
  }
}
