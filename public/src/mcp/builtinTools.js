import { ANTIGEM_THEMES } from "../theme/antigemThemes";
import { uiAction } from "../store/ui-gemini";

const NOTES_STORAGE_KEY = "antaryami_mcp_notes_v1";
const WEB_CACHE_TTL_MS = 5 * 60 * 1000;
const webToolCache = new Map();

function stripWikiHtml(raw = "") {
  return String(raw)
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function loadNotes() {
  try {
    const raw = localStorage.getItem(NOTES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveNotes(notes) {
  try {
    localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
  } catch {}
}

function safeEvalMath(expression) {
  const expr = String(expression || "").trim();
  if (!expr) throw new Error("Expression is required.");
  const sanitized = expr
    .replace(/\^/g, "**")
    .replace(/\bpi\b/gi, "Math.PI")
    .replace(/\be\b/g, "Math.E")
    .replace(/\b(sqrt|sin|cos|tan|abs|round|floor|ceil|log|min|max)\b/gi, (m) =>
      `Math.${m.toLowerCase()}`
    );

  // Only allow numbers, operators, whitespace, parens, commas, dots, and Math.* identifiers
  const stripped = sanitized.replace(/Math\.(PI|E|sqrt|sin|cos|tan|abs|round|floor|ceil|log|min|max)/g, "");
  if (/[^0-9+\-*/%().,\s*]/.test(stripped)) {
    throw new Error("Unsupported characters in math expression.");
  }
  // eslint-disable-next-line no-new-func
  const val = Function(`"use strict"; return (${sanitized});`)();
  if (typeof val !== "number" || !Number.isFinite(val)) {
    throw new Error("Expression did not produce a finite number.");
  }
  return String(val);
}

const WEATHER_CODES = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Foggy",
  48: "Rime fog",
  51: "Light drizzle",
  61: "Light rain",
  63: "Moderate rain",
  65: "Heavy rain",
  71: "Light snow",
  80: "Rain showers",
  95: "Thunderstorm",
};

const KEY_INFOBOX_FIELDS = new Set([
  "post",
  "incumbent",
  "incumbents",
  "incumbent_since",
  "acting",
  "officeholder",
  "leader_name",
  "leader_name1",
  "leader_title1",
  "prime_minister",
  "president",
  "chief_minister",
  "deputy",
  "monarch",
  "governor",
  "chancellor",
  "mayor",
  "ceo",
  "chairperson",
  "director",
  "winner",
  "status",
  "term_start",
  "term_start1",
  "appointed",
  "capital",
  "population_total",
  "population_estimate",
]);

function cleanWikitextValue(raw = "") {
  let s = String(raw || "")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<ref[^>]*\/>/gi, " ")
    .replace(/<ref[\s\S]*?<\/ref>/gi, " ")
    .replace(/<br\s*\/?>/gi, ", ");

  s = s.replace(
    /\{\{\s*(?:start date(?: and age)?|end date(?: and age)?|as of)\s*\|\s*(\d{4})(?:\|(\d{1,2}))?(?:\|(\d{1,2}))?[^}]*\}\}/gi,
    (_, y, m, d) => [d, m, y].filter(Boolean).join("/")
  );
  s = s.replace(
    /\{\{\s*(?:nowrap|small|abbr|native name|lang\|[a-z-]+)\s*\|([^|{}]+)(?:\|[^}]*)?\}\}/gi,
    "$1"
  );
  s = s.replace(
    /\{\{\s*(?:plainlist|unbulleted list|ubl|hlist|flatlist)\s*\|([\s\S]*?)\}\}/gi,
    "$1"
  );

  for (let i = 0; i < 3; i += 1) {
    s = s.replace(/\{\{[^{}]*\}\}/g, " ");
  }

  return s
    .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, "$1")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/''+/g, "")
    .replace(/\s*\*\s*/g, ", ")
    .replace(/\s*,\s*,+/g, ", ")
    .replace(/\s+/g, " ")
    .replace(/^[\s,;:]+|[\s,;]+$/g, "")
    .trim();
}

function extractInfoboxFacts(wikitext = "") {
  const src = String(wikitext || "");
  const startMatch = /\{\{\s*Infobox\b/i.exec(src);
  if (!startMatch) return [];

  let depth = 0;
  let endIdx = -1;
  for (let i = startMatch.index; i < src.length - 1; i += 1) {
    if (src[i] === "{" && src[i + 1] === "{") {
      depth += 1;
      i += 1;
    } else if (src[i] === "}" && src[i + 1] === "}") {
      depth -= 1;
      i += 1;
      if (depth === 0) {
        endIdx = i + 1;
        break;
      }
    }
  }
  const block =
    endIdx > startMatch.index
      ? src.slice(startMatch.index, endIdx)
      : src.slice(startMatch.index, startMatch.index + 3000);

  const facts = [];
  let braceDepth = 0;
  let bracketDepth = 0;
  let currentKey = null;
  let currentVal = [];

  const flush = () => {
    if (!currentKey) return;
    const k = currentKey.toLowerCase();
    if (KEY_INFOBOX_FIELDS.has(k)) {
      const cleaned = cleanWikitextValue(currentVal.join(" "));
      if (cleaned && cleaned.length <= 180) {
        facts.push(`${k}: ${cleaned}`);
      }
    }
    currentKey = null;
    currentVal = [];
  };

  for (const line of block.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (braceDepth === 1 && bracketDepth === 0 && trimmed.startsWith("|")) {
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx > 1) {
        flush();
        currentKey = trimmed.slice(1, eqIdx).trim();
        currentVal = [trimmed.slice(eqIdx + 1).trim()];
      } else if (currentKey) {
        currentVal.push(trimmed);
      }
    } else if (currentKey) {
      currentVal.push(trimmed);
    }

    for (let i = 0; i < line.length; i += 1) {
      if (line[i] === "{" && line[i + 1] === "{") {
        braceDepth += 1;
        i += 1;
      } else if (line[i] === "}" && line[i + 1] === "}") {
        braceDepth = Math.max(0, braceDepth - 1);
        i += 1;
      } else if (line[i] === "[" && line[i + 1] === "[") {
        bracketDepth += 1;
        i += 1;
      } else if (line[i] === "]" && line[i + 1] === "]") {
        bracketDepth = Math.max(0, bracketDepth - 1);
        i += 1;
      }
    }
  }
  flush();

  return facts.slice(0, 8);
}

export async function runBuiltinMcpTool(serverId, toolName, args = {}, dispatch) {
  // 1. Web & Utilities
  if (serverId === "antaryami-web") {
    if (toolName === "calculate") {
      const value = safeEvalMath(args.expression);
      return `${args.expression} = ${value}`;
    }

    if (toolName === "get_current_time") {
      const tz =
        args.timeZone ||
        Intl.DateTimeFormat().resolvedOptions().timeZone ||
        "UTC";
      const now = new Date();
      const formatted = new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        dateStyle: "full",
        timeStyle: "medium",
      }).format(now);
      return `Current time (${tz}): ${formatted}`;
    }

    if (toolName === "get_weather") {
      const city = String(args.city || "").trim();
      if (!city) throw new Error("City name is required.");
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          city
        )}&count=1&language=en&format=json`
      );
      const geoData = await geoRes.json();
      const place = geoData?.results?.[0];
      if (!place) {
        return `Could not find weather coordinates for "${city}".`;
      }
      const wxRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&timezone=auto`
      );
      const wx = await wxRes.json();
      const cur = wx?.current || {};
      const cond = WEATHER_CODES[cur.weather_code] || "Current conditions";
      return `${place.name}, ${place.country}: ${cond}, ${cur.temperature_2m}°C (feels like ${cur.apparent_temperature}°C), humidity ${cur.relative_humidity_2m}%, wind ${cur.wind_speed_10m} km/h.`;
    }

    if (toolName === "wikipedia_search") {
      const query = String(args.query || "").trim();
      if (!query) throw new Error("Search query is required.");
      const cacheKey = `wiki2:${query.toLowerCase()}`;
      const hit = webToolCache.get(cacheKey);
      if (hit && Date.now() < hit.expiresAt) return hit.value;

      const wikiRes = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
          query
        )}&srlimit=4&srprop=snippet&generator=search&gsrsearch=${encodeURIComponent(
          query
        )}&gsrlimit=2&prop=extracts|revisions&exintro=1&explaintext=1&exchars=2200&exlimit=2&rvprop=content&rvsection=0&rvslots=main&redirects=1&format=json&origin=*`
      );
      const wikiJson = await wikiRes.json();
      const hits = Array.isArray(wikiJson?.query?.search)
        ? wikiJson.query.search
        : [];
      const pages = Object.values(wikiJson?.query?.pages || {}).sort(
        (a, b) => (a.index || 0) - (b.index || 0)
      );
      if (hits.length === 0 && pages.length === 0) {
        return `No Wikipedia article found for "${query}".`;
      }

      const infoboxSections = pages
        .map((p) => {
          const wikitext =
            p?.revisions?.[0]?.slots?.main?.["*"] || p?.revisions?.[0]?.["*"] || "";
          const facts = extractInfoboxFacts(wikitext);
          if (facts.length === 0) return "";
          return `## ${p.title} — Current Infobox Facts\n${facts.join("\n")}`;
        })
        .filter(Boolean);

      const extracts = pages
        .filter((p) => p?.extract)
        .map((p) => `## ${p.title}\n${String(p.extract).trim()}`);
      const snippets = hits
        .map((h, i) => `${i + 1}. ${h.title}: ${stripWikiHtml(h.snippet)}`)
        .join("\n");
      const out = [
        infoboxSections.join("\n\n"),
        snippets ? `Search snippets:\n${snippets}` : "",
        extracts.join("\n\n"),
      ]
        .filter(Boolean)
        .join("\n\n");

      webToolCache.set(cacheKey, {
        value: out,
        expiresAt: Date.now() + WEB_CACHE_TTL_MS,
      });
      return out || `No summary available for "${query}".`;
    }
  }

  // 2. Notes & To-Dos
  if (serverId === "antaryami-notes") {
    const notes = loadNotes();
    if (toolName === "create_note") {
      const item = {
        id: `note_${Date.now()}`,
        title: String(args.title || "Untitled").trim(),
        content: String(args.content || "").trim(),
        createdAt: new Date().toISOString(),
      };
      notes.unshift(item);
      saveNotes(notes);
      return `Saved note "${item.title}" (${item.id}). Total notes: ${notes.length}.`;
    }

    if (toolName === "list_notes") {
      if (notes.length === 0) return "No notes saved yet.";
      return notes
        .map((n, idx) => `${idx + 1}. [${n.title}] (${n.id}): ${n.content}`)
        .join("\n");
    }

    if (toolName === "search_notes") {
      const q = String(args.query || "").toLowerCase();
      const hits = notes.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q)
      );
      if (!hits.length) return `No notes match "${args.query}".`;
      return hits
        .map((n) => `• ${n.title} (${n.id}): ${n.content}`)
        .join("\n");
    }

    if (toolName === "delete_note") {
      const q = String(args.query || "").toLowerCase();
      const next = notes.filter(
        (n) =>
          n.id.toLowerCase() !== q && !n.title.toLowerCase().includes(q)
      );
      const removed = notes.length - next.length;
      saveNotes(next);
      return removed > 0
        ? `Deleted ${removed} matching note(s).`
        : `No note matched "${args.query}".`;
    }
  }

  // 3. Theme Studio
  if (serverId === "antaryami-theme") {
    if (toolName === "list_themes") {
      const darks = ANTIGEM_THEMES.filter((t) => t.dark)
        .map((t) => t.name)
        .join(", ");
      const lights = ANTIGEM_THEMES.filter((t) => !t.dark)
        .map((t) => t.name)
        .join(", ");
      return `Dark themes (${ANTIGEM_THEMES.filter((t) => t.dark).length}): ${darks}\nLight themes (${ANTIGEM_THEMES.filter((t) => !t.dark).length}): ${lights}`;
    }

    if (toolName === "set_theme") {
      const q = String(args.themeName || "").trim().toLowerCase();
      const match =
        ANTIGEM_THEMES.find((t) => t.id.toLowerCase() === q) ||
        ANTIGEM_THEMES.find((t) => t.name.toLowerCase() === q) ||
        ANTIGEM_THEMES.find((t) => t.name.toLowerCase().includes(q));
      if (!match) {
        return `Theme "${args.themeName}" not found.`;
      }
      dispatch?.(uiAction.selectTheme({ theme: match }));
      return `Applied theme "${match.name}" (${match.dark ? "Dark" : "Light"} mode).`;
    }
  }

  // 4. Beep Companion
  if (serverId === "antaryami-beep") {
    if (toolName === "beep_react") {
      const action = String(args.action || "wave").toLowerCase();
      const message = args.message ? String(args.message) : "";
      window.dispatchEvent(
        new CustomEvent("antaryami:beep-action", {
          detail: { action, message },
        })
      );
      return `Triggered Beep action "${action}"${
        message ? ` with message "${message}"` : ""
      }.`;
    }
  }

  throw new Error(`Unknown built-in tool: ${serverId}/${toolName}`);
}
