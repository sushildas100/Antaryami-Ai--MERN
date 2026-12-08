// Antigem-parity Pets definitions: 8 coded pets, 32 palettes, extra options, personality lines, and power presets.

export const PET_POWER_PRESETS = [
  {
    id: "SAVER",
    label: "Saver",
    sub: "Goes still 2 s after you leave it · 20 fps while floating · 30 fps while moving",
    restAfterS: 2,
    idleFps: 20,
    moveFps: 30,
  },
  {
    id: "BALANCED",
    label: "Balanced",
    sub: "Goes still 5 s after you leave it · 30 fps while floating · full speed while moving",
    restAfterS: 5,
    idleFps: 30,
    moveFps: 0,
  },
  {
    id: "LIVELY",
    label: "Lively",
    sub: "Stays animated for 15 s after each touch or trick · 30 fps while floating",
    restAfterS: 15,
    idleFps: 30,
    moveFps: 0,
  },
  {
    id: "ALWAYS",
    label: "Always on",
    sub: "Never goes still: it keeps bobbing and breathing the whole time",
    restAfterS: 0,
    idleFps: 30,
    moveFps: 0,
  },
];

export const REST_AFTER_OPTIONS = [2, 5, 10, 15, 30, 60, 0];
export const SLEEP_AFTER_OPTIONS = [30, 50, 120, 300, 0];
export const IDLE_FPS_OPTIONS = [15, 20, 30, 60];
export const MOVE_FPS_OPTIONS = [30, 60, 0];

export const PET_KINDS = [
  {
    id: "gemmy",
    name: "Gemmy",
    emoji: "💜",
    treatEmoji: "⭐",
    specialEmoji: "✨",
    specialLabel: "Sparkle",
    tag: "Gem buddy",
    about:
      "The original. A gumdrop gem buddy with a star antenna: waves, dances, and its star glows while the agent thinks.",
    palettes: [
      {
        name: "Classic",
        body: ["#C9BCFF", "#8F7DFF", "#5B57E0"],
        limb: "#5B52D6",
        ink: "#2E2A6B",
        gem: "#FFD45E",
      },
      {
        name: "Mint",
        body: ["#D2FFEE", "#6FE3B8", "#22A884"],
        limb: "#1E9A78",
        ink: "#1C4A3E",
        gem: "#FFD45E",
      },
      {
        name: "Sunset",
        body: ["#FFDCC8", "#FF9C7A", "#F0607A"],
        limb: "#E0566E",
        ink: "#5A2236",
        gem: "#FFE27A",
      },
      {
        name: "Midnight",
        body: ["#9AA6E6", "#4B4F9E", "#2A2B66"],
        limb: "#3A3C88",
        ink: "#14153A",
        gem: "#7FF3FF",
      },
    ],
  },
  {
    id: "kitsu",
    name: "Kitsu",
    emoji: "🦊",
    treatEmoji: "🍣",
    specialEmoji: "🔥",
    specialLabel: "Tail fan",
    tag: "Nine-tailed fox",
    about:
      "A fox spirit with up to nine fluffy tails. They fan out when it's happy, puff up when it's annoyed and curl around it when it sleeps. Foxfire circles it while the agent thinks.",
    optionLabel: "Tails",
    optionValues: ["1", "3", "5", "7", "9"],
    defaultOption: 4,
    palettes: [
      {
        name: "Amber",
        fur: ["#FFC27E", "#FF9A3C", "#EE7420"],
        cream: "#FFF3E0",
        tip: "#FFFFFF",
        innerEar: "#FFB9A0",
        socks: "#6B3A1E",
        ink: "#5A2E12",
        fire: "#8AF0FF",
      },
      {
        name: "Snow",
        fur: ["#FFFFFF", "#F1F3FF", "#D9DEF5"],
        cream: "#FFFFFF",
        tip: "#C6B8FF",
        innerEar: "#FFC2D6",
        socks: "#D0D4EE",
        ink: "#4A4870",
        fire: "#B9A8FF",
      },
      {
        name: "Spirit",
        fur: ["#DCD0FF", "#A894FF", "#7E6BFF"],
        cream: "#F3EEFF",
        tip: "#9FF5FF",
        innerEar: "#FFC2E6",
        socks: "#5B4FD0",
        ink: "#2E2A6B",
        fire: "#9FF5FF",
      },
      {
        name: "Shadow",
        fur: ["#7A7394", "#4B4560", "#2E2A40"],
        cream: "#CFC8E0",
        tip: "#FFB347",
        innerEar: "#FF9FB0",
        socks: "#1E1A2A",
        ink: "#15121F",
        fire: "#FFB347",
      },
    ],
  },
  {
    id: "frost",
    name: "Frost",
    emoji: "🐻‍❄️",
    treatEmoji: "🐟",
    specialEmoji: "🪓",
    specialLabel: "Chop",
    specialLabelAlt: "Stomp",
    tag: "Polar bear cub",
    about:
      "A round polar bear cub in a striped scarf, with a little wood axe (you can put it away). Chops wood, stomps snow, and snowflakes drift down while the agent works.",
    optionLabel: "Little axe",
    optionValues: ["On", "Off"],
    defaultOption: 0,
    palettes: [
      {
        name: "Polar",
        fur: ["#FFFFFF", "#F2F6FB", "#D5E1EE"],
        muzzle: "#F7F1E6",
        innerEar: "#DCC5CF",
        scarf: "#E5484D",
        stripe: "#FFFFFF",
        ink: "#34485C",
      },
      {
        name: "Arctic",
        fur: ["#F3FBFF", "#D6EEFF", "#A9D4F5"],
        muzzle: "#FFFFFF",
        innerEar: "#B8D7EE",
        scarf: "#1FB5A8",
        stripe: "#E8FFFB",
        ink: "#23506F",
      },
      {
        name: "Honey",
        fur: ["#FFF4DC", "#F7DFAE", "#E6BF7A"],
        muzzle: "#FFF8EA",
        innerEar: "#E3A98F",
        scarf: "#3DAA5C",
        stripe: "#F2FFE8",
        ink: "#6A4A22",
      },
      {
        name: "Cocoa",
        fur: ["#C99470", "#A9744F", "#7E5235"],
        muzzle: "#E9CBA7",
        innerEar: "#8A5A3C",
        scarf: "#F2C230",
        stripe: "#FFF6D6",
        ink: "#3A2414",
      },
    ],
  },
  {
    id: "beep",
    name: "Beep",
    emoji: "🤖",
    treatEmoji: "🔋",
    specialEmoji: "📡",
    specialLabel: "Scan",
    tag: "Little robot",
    about:
      "A tiny robot with a screen for a face: every mood gets its own screen, and a loading bar runs while the agent works. Scans, beeps and blinks its antenna.",
    palettes: [
      {
        name: "Silver",
        shell: ["#F5F7FA", "#D8E0EA", "#B8C4D4"],
        trim: "#8D9AA9",
        ink: "#263242",
        glow: "#4FFFB0",
      },
      {
        name: "Retro",
        shell: ["#F9EEDB", "#E4D3B6", "#C8B392"],
        trim: "#9D886C",
        ink: "#3D2E1E",
        glow: "#FFB84D",
      },
      {
        name: "Rose",
        shell: ["#FFE9EF", "#F6C2D0", "#DE9DB0"],
        trim: "#BA738B",
        ink: "#4A2033",
        glow: "#FF7AE0",
      },
      {
        name: "Gold",
        shell: ["#FFF0C4", "#F4D176", "#D9AC48"],
        trim: "#A97E28",
        ink: "#47340E",
        glow: "#7FF3FF",
      },
    ],
  },
  {
    id: "mochi",
    name: "Mochi",
    emoji: "🐱",
    treatEmoji: "🥛",
    specialEmoji: "😽",
    specialLabel: "Stretch",
    tag: "Round cat",
    about:
      "A soft, round cat. Twitches its whiskers, swishes its tail, flattens its ears when annoyed and loves a good stretch. Optional collar bell.",
    optionLabel: "Collar bell",
    optionValues: ["On", "Off"],
    defaultOption: 0,
    palettes: [
      {
        name: "Snow",
        fur: ["#FFFFFF", "#F6F2FA", "#E2DAEC"],
        ink: "#4A3F5C",
        innerEar: "#FFB8CC",
        nose: "#FF8FA8",
        stripes: null,
        muzzle: null,
        whisker: "#4A3F5C",
      },
      {
        name: "Ginger",
        fur: ["#FFDDB0", "#FFB36B", "#F08A3C"],
        ink: "#6B3412",
        innerEar: "#FFB8A0",
        nose: "#FF8F8F",
        stripes: "#C9601E",
        muzzle: "#FFF1E0",
        whisker: "#6B3412",
      },
      {
        name: "Tuxedo",
        fur: ["#5E5E6E", "#3A3A48", "#26262F"],
        ink: "#15151C",
        innerEar: "#FF9FB8",
        nose: "#FF8FA8",
        stripes: null,
        muzzle: "#FFFFFF",
        whisker: "#E6E6EE",
      },
      {
        name: "Tabby",
        fur: ["#DDE1E8", "#B4BAC8", "#8E95A6"],
        ink: "#3A3F4D",
        innerEar: "#F5B7C8",
        nose: "#E88FA0",
        stripes: "#6E7486",
        muzzle: "#F2F3F7",
        whisker: "#3A3F4D",
      },
    ],
  },
  {
    id: "cinder",
    name: "Cinder",
    emoji: "🐉",
    treatEmoji: "🌶️",
    specialEmoji: "🔥",
    specialLabel: "Fire puff",
    tag: "Baby dragon",
    about:
      "A baby dragon with little horns and wings that flap when it flies. Puffs smoke while the agent works (and when it's annoyed), and can breathe a small fire.",
    palettes: [
      {
        name: "Ember",
        scales: ["#FFBC9A", "#FF7A4F", "#D9472E"],
        belly: "#FFE2B0",
        horn: "#FFF1D6",
        wing: "#FF9A6B",
        ink: "#5A1E12",
      },
      {
        name: "Jade",
        scales: ["#C2F7D8", "#5FD394", "#2E9E63"],
        belly: "#F3F8C8",
        horn: "#FFF8DC",
        wing: "#8FE6B0",
        ink: "#13422A",
      },
      {
        name: "Sapphire",
        scales: ["#CDE6FF", "#7FB2FF", "#3E6FE0"],
        belly: "#E2F1FF",
        horn: "#FFF6E0",
        wing: "#9CC4FF",
        ink: "#152B5E",
      },
      {
        name: "Amethyst",
        scales: ["#E8D4FF", "#B38AFF", "#7F4FD9"],
        belly: "#FFE3F6",
        horn: "#FFF2DC",
        wing: "#C8A8FF",
        ink: "#32185E",
      },
    ],
  },
  {
    id: "mist",
    name: "Mist",
    emoji: "👻",
    treatEmoji: "🍬",
    specialEmoji: "🌫️",
    specialLabel: "Vanish",
    tag: "Little ghost",
    about:
      "A small, friendly ghost. Floats higher than the others, ripples its hem, glows while the agent works and can vanish for a moment.",
    palettes: [
      {
        name: "Classic",
        sheet: ["#FFFFFF", "#F4F6FF", "#DDE3FA"],
        ink: "#5B5F8A",
        glow: "#C8D2FF",
      },
      {
        name: "Mint",
        sheet: ["#F2FFF9", "#CFF7E6", "#A2E9CE"],
        ink: "#2F6B57",
        glow: "#B8FFE6",
      },
      {
        name: "Lilac",
        sheet: ["#F8F2FF", "#E2D4FF", "#C3ABFF"],
        ink: "#4E3A7A",
        glow: "#E0D0FF",
      },
      {
        name: "Pumpkin",
        sheet: ["#FFF4E6", "#FFDDB5", "#FFB067"],
        ink: "#7A4318",
        glow: "#FFD08A",
      },
    ],
  },
  {
    id: "lotl",
    name: "Lotl",
    emoji: "🦎",
    treatEmoji: "🦐",
    specialEmoji: "🫧",
    specialLabel: "Bubble",
    tag: "Axolotl",
    about:
      "A smiley axolotl with feathery gills that wiggle, fluff up when it's happy and flare when it's annoyed. Bubbles rise while the agent works.",
    palettes: [
      {
        name: "Pink",
        skin: ["#FFE6EE", "#FFC2D6", "#FF9CBC"],
        gill: "#FF5C8A",
        gillDark: "#D93A6A",
        belly: "#FFF0F5",
        ink: "#7A2A4A",
        spots: false,
      },
      {
        name: "Wild",
        skin: ["#DDE8C8", "#B7C99A", "#8FA474"],
        gill: "#D06C8C",
        gillDark: "#A54766",
        belly: "#EEF2DE",
        ink: "#3A4A2A",
        spots: true,
      },
      {
        name: "Gold",
        skin: ["#FFF3CC", "#FFE39A", "#F5C04A"],
        gill: "#FF8A5B",
        gillDark: "#D9603A",
        belly: "#FFF8E0",
        ink: "#6E4A12",
        spots: false,
      },
      {
        name: "Blue",
        skin: ["#E4F2FF", "#BFE0FF", "#8FC0F5"],
        gill: "#5C7BFF",
        gillDark: "#3A55D0",
        belly: "#F0F8FF",
        ink: "#1E3A6E",
        spots: false,
      },
    ],
  },
];

export const PET_KIND_MAP = Object.fromEntries(PET_KINDS.map((p) => [p.id, p]));

export function getPetMeta(kindId) {
  return PET_KIND_MAP[kindId] || PET_KIND_MAP.gemmy;
}

export function getPetDisplayName(settings, kindId = settings?.kind) {
  if (kindId === "pack") {
    const pack = (settings?.picturePets || []).find((p) => p.id === settings?.packId);
    const nick = settings?.packLooks?.[settings?.packId]?.nickname?.trim();
    return nick || pack?.name || "Picture pet";
  }
  const meta = getPetMeta(kindId);
  const nick = settings?.looks?.[kindId]?.nickname?.trim();
  return nick || meta.name;
}

export function getPetLook(settings, kindId = settings?.kind) {
  const meta = getPetMeta(kindId);
  const raw = settings?.looks?.[kindId] || {};
  const palette =
    typeof raw.palette === "number"
      ? Math.max(0, Math.min(meta.palettes.length - 1, raw.palette))
      : 0;
  const defOpt = meta.defaultOption ?? 0;
  const option =
    meta.optionValues &&
    typeof raw.option === "number" &&
    raw.option >= 0 &&
    raw.option < meta.optionValues.length
      ? raw.option
      : defOpt;
  const nickname = typeof raw.nickname === "string" ? raw.nickname.slice(0, 24) : "";
  return { palette, option, nickname };
}

export function getPetSpecialLabel(settings, kindId = settings?.kind) {
  const meta = getPetMeta(kindId);
  const look = getPetLook(settings, kindId);
  if (kindId === "frost" && look.option === 1) {
    return meta.specialLabelAlt || "Stomp";
  }
  return meta.specialLabel;
}

export function detectPowerPreset(settings) {
  return (
    PET_POWER_PRESETS.find(
      (p) =>
        p.restAfterS === settings.restAfterS &&
        p.idleFps === settings.idleFps &&
        p.moveFps === settings.moveFps
    ) || null
  );
}

export const PET_LINES_BY_KIND = {
  gemmy: {
    hello: ["Hi! 👋", "Hey there! ✨", "Hello, friend! 💜"],
    tap: [
      "Hehe, that tickles! ✨",
      "Need a hand? 💡",
      "You're doing great! ✨",
      "Coffee break? ☕",
      "Bugs? Where?! 🐛",
    ],
    special: "Shine bright! ✨",
    eat: "Star cookie! ⭐",
    work: ["On it! 💡", "Thinking… 🤔", "Synthesizing ideas ✨"],
  },
  kitsu: {
    hello: ["Kon kon! 🦊", "Hi! 👋", "Tail's wagging for you! 🦊"],
    tap: [
      "My tails are fluffier than yours ✨",
      "Want to see a fox trick? 🦊",
      "Foxfire? Totally safe. Mostly. 🔥",
      "Ears are for pats! 🥰",
      "I'm sly, but I'm on your side 😏",
    ],
    special: "Behold my tails! ✨",
    eat: "Inari! My favourite! 🦊",
    work: ["Foxfire on, thinking… 🔥", "Chasing answers 🔥"],
  },
  frost: {
    hello: ["Hey. Chilly today, huh? ❄️", "Hi! 👋", "Bear cub reporting! 🐻‍❄️"],
    tap: [
      "Brr! Your hands are warm 🧣",
      "Need firewood? I've got this 🪓",
      "I'm not cuddly. …Okay, a little 🐻‍❄️",
      "Snow day! ❄️",
      "Bear hug? 🤗",
    ],
    special: "Chop chop! 🪓",
    specialNoAxe: "Snow stomp! ❄️",
    eat: "Fish! Fresh from the ice 🐟",
    work: ["Chopping through it 🪓", "Braving the snow ❄️"],
  },
  beep: {
    hello: ["Beep boop! Hello, human 🤖", "Hi! 👋", "Systems online! 🤖"],
    tap: [
      "Input received ✅",
      "Calculating cuteness… 100% 📈",
      "My circuits tingle ⚡",
      "01001000 01101001! 👋",
      "Have you tried turning it off and on? 🔌",
    ],
    special: "Scanning… all systems great ✅",
    eat: "Battery charged! 🔋",
    work: ["Processing… ⚙️", "Computing response ⚡"],
  },
  mochi: {
    hello: ["Mrrow? 🐱", "Hi! 👋", "Purr… hello! 🐱"],
    tap: [
      "Purr… keep going 😽",
      "Is that a laser dot?! 🔴",
      "I knocked your bug off the table 🐛",
      "Pets first, code later 🐾",
      "If it fits, I sit 📦",
    ],
    special: "Stretchhh… purrr 😽",
    eat: "Milk! You're the best 🥛",
    work: ["Watching the cursor 👀", "Kneading answers 🐾"],
  },
  cinder: {
    hello: ["Rawr! (That means hi) 🐉", "Hi! 👋", "Ready to roar! 🐉"],
    tap: [
      "I'm a big scary dragon! …Almost 🐉",
      "Careful, I'm a little spicy 🌶️",
      "Guarding your code like treasure 💎",
      "My wings are still growing 🪽",
      "Cold hands? I can help 🔥",
    ],
    special: "Fwoosh! 🔥",
    eat: "Spicy! I love it 🌶️",
    work: ["Warming up the engines 🔥", "Stoking the embers 🔥"],
  },
  mist: {
    hello: ["Boo! …did I scare you? 👻", "Hi! 👋", "Floating by! 👻"],
    tap: [
      "Hehe, you can't catch me 👻",
      "I float, therefore I am ☁️",
      "Spooky, but friendly 💜",
      "Your bugs scare ME 🐛",
      "Shh… I'm being mysterious 🌙",
    ],
    special: "Now you see me… 👻",
    special2: "Boo! 👻",
    eat: "Candy! Sweet 🍬",
    work: ["Haunting the code 👻", "Drifting through ideas ☁️"],
  },
  lotl: {
    hello: ["Hiii! Blub blub 💗", "Hi! 👋", "Axolotl smiling at you! 🦎"],
    tap: [
      "I'm smiling. I'm always smiling 😊",
      "Blub! 🫧",
      "I can regrow anything. Even a bad day 💗",
      "Wiggle wiggle 🌊",
      "Water you doing? 💧",
    ],
    special: "Bubble time! 🫧",
    special2: "Pop! 💥",
    eat: "Shrimp! Blub-licious 🦐",
    work: ["Bubbling up ideas 🫧", "Swimming through docs 🫧"],
  },
};

export const SHARED_LINES = {
  grab: ["Woah! 😲", "Where are we going?!", "Up we go! ✋", "Careful with me!"],
  fling: ["Wheeee! 🚀", "Yaaay! 🎢", "Woohoo! 💨"],
  ouch: ["Ouch! 💫", "Oof!", "Bonk! 🤕"],
  dizzy: ["Woah… dizzy 💫", "The room is spinning… 🌀"],
  angry: ["Hey, stop poking! 😠", "Grr! That's enough! 😤"],
  wake: ["Huh?! I'm awake!", "Five more minutes… 😴", "Wha— oh, hi!"],
  done: ["Done! ✨", "Ta-da! 🎉", "All finished! 🚀"],
  dance: "Let's dance! 💃",
  nap: "Nap time… 😴",
  bye: "Bye-bye! 👋",
  yum: "Yum! 😋",
};

export const DEFAULT_PET_SETTINGS = {
  kind: "beep",
  size: 1.0,
  opacity: 1.0,
  activity: 2, // 0 off, 1 rare, 2 normal, 3 often
  wander: true,
  sleepAfterS: 50,
  speech: true,
  bubbleTime: 1.0,
  agentReact: true,
  effects: true,
  haptics: true,
  hideWithKeyboard: false,
  restAfterS: 5,
  idleFps: 30,
  moveFps: 0, // 0 = screen refresh rate
  looks: {},
  packId: "",
  picturePets: [],
  packLooks: {},
  workAnim: 1,
};

export function normalizePetSettings(raw = {}, legacyBeepPalette = 0) {
  const s = { ...DEFAULT_PET_SETTINGS, ...(raw || {}) };
  if (!PET_KIND_MAP[s.kind] && s.kind !== "pack") {
    s.kind = "beep";
  }
  if (s.kind === "pack" && !s.packId) {
    s.kind = "beep";
  }
  s.size = Math.max(0.6, Math.min(1.6, Number(s.size) || 1));
  s.opacity = Math.max(0.35, Math.min(1, Number(s.opacity) || 1));
  s.activity = [0, 1, 2, 3].includes(Number(s.activity)) ? Number(s.activity) : 2;
  s.wander = Boolean(s.wander);
  s.sleepAfterS = Math.max(0, Number(s.sleepAfterS ?? 50));
  s.speech = s.speech !== false;
  s.bubbleTime = Math.max(0.5, Math.min(2.5, Number(s.bubbleTime) || 1));
  s.agentReact = s.agentReact !== false;
  s.effects = s.effects !== false;
  s.haptics = s.haptics !== false;
  s.hideWithKeyboard = Boolean(s.hideWithKeyboard);
  s.restAfterS = Math.max(0, Number(s.restAfterS ?? 5));
  s.idleFps = IDLE_FPS_OPTIONS.includes(Number(s.idleFps)) ? Number(s.idleFps) : 30;
  s.moveFps = MOVE_FPS_OPTIONS.includes(Number(s.moveFps)) ? Number(s.moveFps) : 0;
  s.workAnim = [0, 1, 2].includes(Number(s.workAnim)) ? Number(s.workAnim) : 1;
  s.looks = s.looks && typeof s.looks === "object" ? { ...s.looks } : {};
  s.picturePets = Array.isArray(s.picturePets) ? s.picturePets : [];
  s.packLooks =
    s.packLooks && typeof s.packLooks === "object" ? { ...s.packLooks } : {};

  if (!raw?.looks?.beep && typeof legacyBeepPalette === "number") {
    s.looks.beep = {
      ...(s.looks.beep || {}),
      palette: Math.max(0, Math.min(3, legacyBeepPalette)),
    };
  }
  return s;
}
