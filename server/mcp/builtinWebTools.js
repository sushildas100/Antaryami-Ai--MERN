const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 120;
const webCache = new Map();

function getCached(key) {
  const entry = webCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    webCache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value) {
  if (webCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = webCache.keys().next().value;
    if (oldestKey !== undefined) webCache.delete(oldestKey);
  }
  webCache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
  return value;
}

function stripHtml(raw = "") {
  return String(raw)
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function safeEvalMath(expression) {
  const expr = String(expression || "").trim();
  if (!expr) throw new Error("Expression is required.");
  const sanitized = expr
    .replace(/\^/g, "**")
    .replace(/\bpi\b/gi, "Math.PI")
    .replace(/\be\b/gi, "Math.E")
    .replace(/\b(sqrt|sin|cos|tan|abs|round|floor|ceil|log|min|max)\b/gi, (m) =>
      `Math.${m.toLowerCase()}`
    );

  const stripped = sanitized.replace(
    /Math\.(PI|E|sqrt|sin|cos|tan|abs|round|floor|ceil|log|min|max)/g,
    ""
  );
  if (/[^0-9+\-*/%().,\s*]/.test(stripped)) {
    throw new Error("Unsupported characters in math expression.");
  }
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

  // Convert common Wikipedia date/list templates cleanly before stripping nested templates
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

  // Unwrap remaining balanced inner templates conservatively
  for (let i = 0; i < 3; i += 1) {
    s = s.replace(/\{\{[^{}]*\}\}/g, " ");
  }

  // Convert [[target|label]] -> label and [[target]] -> target
  s = s
    .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, "$1")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/''+/g, "")
    .replace(/\s*\*\s*/g, ", ")
    .replace(/\s*,\s*,+/g, ", ")
    .replace(/\s+/g, " ")
    .replace(/^[\s,;:]+|[\s,;]+$/g, "")
    .trim();

  return s;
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
  const block = endIdx > startMatch.index ? src.slice(startMatch.index, endIdx) : src.slice(startMatch.index, startMatch.index + 3000);

  // Extract top-level `| key = value` lines within depth=1 of the Infobox template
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

async function fastWikipediaSearch(query) {
  const q = String(query || "").trim();
  if (!q) throw new Error("Search query is required.");

  const cacheKey = `wiki2:${q.toLowerCase()}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  // Single combined MediaWiki request: live lead Infobox wikitext + intro extracts + ranked search snippets
  const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    q
  )}&srlimit=4&srprop=snippet&generator=search&gsrsearch=${encodeURIComponent(
    q
  )}&gsrlimit=2&prop=extracts|revisions&exintro=1&explaintext=1&exchars=2200&exlimit=2&rvprop=content&rvsection=0&rvslots=main&redirects=1&format=json&origin=*`;

  const wikiRes = await fetch(wikiUrl, {
    headers: { "User-Agent": "Antaryami-MCP/2.0" },
    signal: AbortSignal.timeout(6500),
  });
  if (!wikiRes.ok) {
    throw new Error(`Wikipedia search HTTP ${wikiRes.status}`);
  }
  const wikiJson = await wikiRes.json();
  const hits = Array.isArray(wikiJson?.query?.search)
    ? wikiJson.query.search
    : [];
  const pages = Object.values(wikiJson?.query?.pages || {}).sort(
    (a, b) => (a.index || 0) - (b.index || 0)
  );

  if (hits.length === 0 && pages.length === 0) {
    return `No Wikipedia results found for "${q}".`;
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
    .map((h, i) => `${i + 1}. ${h.title}: ${stripHtml(h.snippet)}`)
    .join("\n");

  const combined = [
    infoboxSections.join("\n\n"),
    snippets ? `Search snippets:\n${snippets}` : "",
    extracts.join("\n\n"),
  ]
    .filter(Boolean)
    .join("\n\n");

  return setCached(cacheKey, combined || `No summary available for "${q}".`);
}

async function fastWeatherLookup(cityInput) {
  const city = String(cityInput || "").trim();
  if (!city) throw new Error("City name is required.");

  const cacheKey = `wx:${city.toLowerCase()}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const geoRes = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      city
    )}&count=1&language=en&format=json`,
    { signal: AbortSignal.timeout(6000) }
  );
  const geoData = await geoRes.json();
  const place = geoData?.results?.[0];
  if (!place) {
    return `Could not find weather coordinates for "${city}".`;
  }

  const wxRes = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&timezone=auto`,
    { signal: AbortSignal.timeout(6000) }
  );
  const wx = await wxRes.json();
  const cur = wx?.current || {};
  const cond = WEATHER_CODES[cur.weather_code] || "Current conditions";
  const output = `${place.name}, ${place.country}: ${cond}, ${cur.temperature_2m}°C (feels like ${cur.apparent_temperature}°C), humidity ${cur.relative_humidity_2m}%, wind ${cur.wind_speed_10m} km/h.`;

  return setCached(cacheKey, output);
}

const SERVER_BUILTIN_WEB_TOOLS = new Set([
  "calculate",
  "get_current_time",
  "get_weather",
  "wikipedia_search",
]);

export function isServerBuiltinWebTool(serverId, toolName) {
  return serverId === "antaryami-web" && SERVER_BUILTIN_WEB_TOOLS.has(toolName);
}

export async function runServerBuiltinWebTool(toolName, args = {}) {
  const startedAt = Date.now();
  let text = "";

  if (toolName === "calculate") {
    const val = safeEvalMath(args.expression);
    text = `${args.expression} = ${val}`;
  } else if (toolName === "get_current_time") {
    const tz =
      args.timeZone ||
      Intl.DateTimeFormat().resolvedOptions().timeZone ||
      "UTC";
    const formatted = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      dateStyle: "full",
      timeStyle: "medium",
    }).format(new Date());
    text = `Current time (${tz}): ${formatted}`;
  } else if (toolName === "get_weather") {
    text = await fastWeatherLookup(args.city);
  } else if (toolName === "wikipedia_search") {
    text = await fastWikipediaSearch(args.query);
  } else {
    throw new Error(`Unsupported builtin web tool: ${toolName}`);
  }

  return {
    text,
    isError: false,
    durationMs: Date.now() - startedAt,
  };
}

export function describeToolStep(serverId, serverName, toolName, args = {}) {
  if (serverId === "antaryami-web") {
    if (toolName === "wikipedia_search") {
      return {
        kind: "search",
        actionLabel: "Searched Web",
        argPreview: String(args.query || "").trim(),
      };
    }
    if (toolName === "get_weather") {
      return {
        kind: "weather",
        actionLabel: "Checked Weather",
        argPreview: String(args.city || "").trim(),
      };
    }
    if (toolName === "get_current_time") {
      return {
        kind: "clock",
        actionLabel: "Checked Time",
        argPreview: String(args.timeZone || "Local time").trim(),
      };
    }
    if (toolName === "calculate") {
      return {
        kind: "calc",
        actionLabel: "Calculated",
        argPreview: String(args.expression || "").trim(),
      };
    }
  }

  if (serverId === "antaryami-notes") {
    const verbMap = {
      create_note: "Saved Note",
      list_notes: "Listed Notes",
      search_notes: "Searched Notes",
      delete_note: "Deleted Note",
    };
    return {
      kind: "notes",
      actionLabel: verbMap[toolName] || "Notes",
      argPreview: String(args.title || args.query || "").trim(),
    };
  }

  if (serverId === "antaryami-theme") {
    return {
      kind: "theme",
      actionLabel: toolName === "set_theme" ? "Updated Theme" : "Listed Themes",
      argPreview: String(args.themeId || args.mode || "").trim(),
    };
  }

  if (serverId === "antaryami-beep") {
    return {
      kind: "beep",
      actionLabel: "Beep Reacted",
      argPreview: String(args.message || args.action || "").trim(),
    };
  }

  const firstArg = Object.values(args || {}).find(
    (v) => typeof v === "string" || typeof v === "number"
  );
  const cleanTool = String(toolName || "tool").replace(/_/g, " ");
  return {
    kind: "mcp",
    actionLabel: serverName || "MCP",
    argPreview: firstArg ? `${cleanTool} · ${String(firstArg)}` : cleanTool,
  };
}
