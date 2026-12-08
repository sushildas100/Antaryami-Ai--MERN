// Built-in browser MCP tools & Antigem-style 1-click MCP presets + Marketplace catalog

export const BUILTIN_MCP_SERVERS = [
  {
    id: "antaryami-web",
    name: "Web & Utilities",
    subtitle: "Weather, Wikipedia, calculator & world clock",
    transport: "builtin",
    enabled: true,
    status: "connected",
    tools: [
      {
        name: "calculate",
        description: "Evaluate a mathematical expression accurately.",
        enabled: true,
        inputSchema: {
          type: "object",
          properties: {
            expression: {
              type: "string",
              description: "Math expression, e.g. '(25 * 4.5) + sqrt(144)'",
            },
          },
          required: ["expression"],
        },
      },
      {
        name: "get_current_time",
        description: "Get the current date, time, and timezone.",
        enabled: true,
        inputSchema: {
          type: "object",
          properties: {
            timeZone: {
              type: "string",
              description: "Optional IANA timezone like 'Asia/Kolkata' or 'UTC'",
            },
          },
        },
      },
      {
        name: "get_weather",
        description: "Look up live current weather for a city using Open-Meteo.",
        enabled: true,
        inputSchema: {
          type: "object",
          properties: {
            city: {
              type: "string",
              description: "City name, e.g. 'Bengaluru' or 'Tokyo'",
            },
          },
          required: ["city"],
        },
      },
      {
        name: "wikipedia_search",
        description: "Fetch a concise Wikipedia summary for a topic or entity.",
        enabled: true,
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "Topic title or search phrase",
            },
          },
          required: ["query"],
        },
      },
    ],
  },
  {
    id: "antaryami-notes",
    name: "Notes & To-Dos",
    subtitle: "Save, search, and manage local workspace notes",
    transport: "builtin",
    enabled: true,
    status: "connected",
    tools: [
      {
        name: "create_note",
        description: "Save a new note or to-do item into Antaryami workspace notes.",
        enabled: true,
        inputSchema: {
          type: "object",
          properties: {
            title: { type: "string", description: "Short title of the note" },
            content: { type: "string", description: "Note body or checklist text" },
          },
          required: ["title", "content"],
        },
      },
      {
        name: "list_notes",
        description: "List saved notes and to-do items in the workspace.",
        enabled: true,
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
      {
        name: "search_notes",
        description: "Search saved notes by keyword.",
        enabled: true,
        inputSchema: {
          type: "object",
          properties: {
            query: { type: "string", description: "Keyword to search in notes" },
          },
          required: ["query"],
        },
      },
      {
        name: "delete_note",
        description: "Delete a saved note by title or ID.",
        enabled: true,
        inputSchema: {
          type: "object",
          properties: {
            query: { type: "string", description: "Note ID or title substring" },
          },
          required: ["query"],
        },
      },
    ],
  },
  {
    id: "antaryami-theme",
    name: "Theme Studio",
    subtitle: "Switch dark/light mode and any of 44 workspace themes",
    transport: "builtin",
    enabled: true,
    status: "connected",
    tools: [
      {
        name: "list_themes",
        description: "List available dark and light Antaryami themes.",
        enabled: true,
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
      {
        name: "set_theme",
        description: "Apply a built-in Antaryami color theme by name or id.",
        enabled: true,
        inputSchema: {
          type: "object",
          properties: {
            themeName: {
              type: "string",
              description: "Theme name like 'Obsidian', 'Nebula', 'Dracula', 'Porcelain'",
            },
          },
          required: ["themeName"],
        },
      },
    ],
  },
  {
    id: "antaryami-beep",
    name: "Beep Companion",
    subtitle: "Control Beep mascot animations and palette from chat",
    transport: "builtin",
    enabled: true,
    status: "connected",
    tools: [
      {
        name: "beep_react",
        description: "Make the interactive Beep robot perform an animation or show a bubble.",
        enabled: true,
        inputSchema: {
          type: "object",
          properties: {
            action: {
              type: "string",
              enum: ["wave", "dance", "spin", "think", "treat", "special"],
              description: "Animation action for Beep",
            },
            message: {
              type: "string",
              description: "Optional short speech bubble for Beep",
            },
          },
          required: ["action"],
        },
      },
    ],
  },
];

export const MCP_CATALOG = [
  {
    id: "antaryami-web",
    name: "Web & Utilities",
    category: "builtin",
    trust: "Built-in",
    subtitle: "Live weather, Wikipedia summaries, calculator & world clock",
    description:
      "Runs natively inside your browser with zero external server required. Gives Antaryami real-time weather (Open-Meteo), accurate math evaluation, clock awareness, and Wikipedia lookup.",
    readme:
      "### Web & Utilities (`antaryami-web`)\n\nBuilt directly into Antaryami.\n\n- **calculate**: Safe arithmetic & math evaluator\n- **get_current_time**: Live timezone-aware date/time\n- **get_weather**: Real-time weather via Open-Meteo\n- **wikipedia_search**: Live Wikipedia REST summary lookup",
    config: BUILTIN_MCP_SERVERS[0],
  },
  {
    id: "antaryami-notes",
    name: "Notes & To-Dos",
    category: "builtin",
    trust: "Built-in",
    subtitle: "Persistent local workspace notes (AntiGem Notes parity)",
    description:
      "Mirrors AntiGem's Notes MCP integration locally in your browser so Antaryami can save, search, and organize quick notes during chat.",
    readme:
      "### Notes & To-Dos (`antaryami-notes`)\n\nStores structured notes locally in your workspace.\n\n- **create_note**, **list_notes**, **search_notes**, **delete_note**",
    config: BUILTIN_MCP_SERVERS[1],
  },
  {
    id: "antaryami-theme",
    name: "Theme Studio",
    category: "builtin",
    trust: "Built-in",
    subtitle: "Live UI appearance switching (AntiGem Theme MCP parity)",
    description:
      "Allows Antaryami to list and apply any of the 44 built-in dark and light themes directly from conversation.",
    readme:
      "### Theme Studio (`antaryami-theme`)\n\nAsk things like *\"Switch to Dracula theme\"* or *\"Show light themes\"*.\n\n- **list_themes**, **set_theme**",
    config: BUILTIN_MCP_SERVERS[2],
  },
  {
    id: "antaryami-beep",
    name: "Beep Companion",
    category: "builtin",
    trust: "Built-in",
    subtitle: "Trigger Beep robot animations & bubbles (AntiGem Pet MCP parity)",
    description:
      "Lets the assistant interact with Beep — making it wave, dance, spin, think, or display custom speech bubbles.",
    readme:
      "### Beep Companion (`antaryami-beep`)\n\n- **beep_react**: `wave`, `dance`, `spin`, `think`, `treat`, `special`",
    config: BUILTIN_MCP_SERVERS[3],
  },
  {
    id: "context7",
    name: "Context7 Docs",
    category: "remote",
    trust: "Verified Remote",
    subtitle: "Up-to-date framework & SDK docs over Streamable HTTP",
    description:
      "Fetches live version-specific documentation and code examples for React, Node.js, Tailwind, MongoDB, and thousands of open-source libraries.",
    readme:
      "### Context7 Remote MCP\n\n- **Transport**: Streamable HTTP (`https://mcp.context7.com/mcp`)\n- **Headers**: None required for standard usage (optional `CONTEXT7_API_KEY` header supported).",
    config: {
      id: "context7",
      name: "Context7 Docs",
      transport: "http",
      url: "https://mcp.context7.com/mcp",
      headers: {},
      enabled: true,
    },
  },
  {
    id: "deepwiki",
    name: "DeepWiki",
    category: "remote",
    trust: "Verified Remote",
    subtitle: "Ask architectural questions about any public GitHub repo",
    description:
      "Remote MCP server by Cognition/Devin that lets Antaryami inspect repo structure, read DeepWiki docs, and answer codebase questions.",
    readme:
      "### DeepWiki Remote MCP\n\n- **Transport**: Streamable HTTP (`https://mcp.deepwiki.com/mcp`)\n- **No API key required** for public repositories.",
    config: {
      id: "deepwiki",
      name: "DeepWiki",
      transport: "http",
      url: "https://mcp.deepwiki.com/mcp",
      headers: {},
      enabled: true,
    },
  },
  {
    id: "google-stitch",
    name: "Google Stitch",
    category: "remote",
    trust: "Verified Remote",
    subtitle: "UI design & prototyping MCP (requires X-Goog-Api-Key)",
    description:
      "Same Google Stitch MCP preset featured in AntiGem. Connects over HTTPS with your X-Goog-Api-Key header.",
    readme:
      "### Google Stitch MCP\n\n- **Endpoint**: `https://stitch.googleapis.com/mcp`\n- **Required Header**: `X-Goog-Api-Key: YOUR_KEY`",
    config: {
      id: "google-stitch",
      name: "Google Stitch",
      transport: "http",
      url: "https://stitch.googleapis.com/mcp",
      headers: { "X-Goog-Api-Key": "" },
      enabled: true,
    },
  },
  {
    id: "huggingface",
    name: "Hugging Face",
    category: "remote",
    trust: "Verified Remote",
    subtitle: "Search models, datasets, Spaces & papers over MCP",
    description:
      "Connects Antaryami to Hugging Face Hub tools for searching models, datasets, spaces, and ML papers.",
    readme:
      "### Hugging Face Remote MCP\n\n- **Endpoint**: `https://huggingface.co/mcp`\n- Optional `Authorization: Bearer hf_...` header for private Spaces.",
    config: {
      id: "huggingface",
      name: "Hugging Face",
      transport: "http",
      url: "https://huggingface.co/mcp",
      headers: {},
      enabled: true,
    },
  },
  {
    id: "filesystem",
    name: "Filesystem (Stdio)",
    category: "stdio",
    trust: "Local Stdio",
    subtitle: "Read & list local project files via Node backend",
    description:
      "Spawns `@modelcontextprotocol/server-filesystem` on your Express server to read, search, and inspect allowed local directories.",
    readme:
      "### Filesystem Stdio MCP\n\nRequires running the Express backend locally (`server/`).\n\n- **Command**: `npx`\n- **Args**: `-y @modelcontextprotocol/server-filesystem .`",
    config: {
      id: "filesystem",
      name: "Filesystem",
      transport: "stdio",
      command: "npx",
      args: "-y @modelcontextprotocol/server-filesystem .",
      cwd: "",
      env: {},
      enabled: true,
    },
  },
  {
    id: "memory",
    name: "Knowledge Memory (Stdio)",
    category: "stdio",
    trust: "Local Stdio",
    subtitle: "Persistent entity & relation knowledge graph",
    description:
      "Spawns `@modelcontextprotocol/server-memory` locally on your backend for long-term entity memory across chats.",
    readme:
      "### Knowledge Memory Stdio MCP\n\n- **Command**: `npx`\n- **Args**: `-y @modelcontextprotocol/server-memory`",
    config: {
      id: "memory",
      name: "Memory Graph",
      transport: "stdio",
      command: "npx",
      args: "-y @modelcontextprotocol/server-memory",
      cwd: "",
      env: {},
      enabled: true,
    },
  },
  {
    id: "github-stdio",
    name: "GitHub (Stdio)",
    category: "stdio",
    trust: "Local Stdio",
    subtitle: "Manage GitHub issues, PRs & code (needs GITHUB_PERSONAL_ACCESS_TOKEN)",
    description:
      "Connects via stdio to GitHub's official MCP package using your personal access token in environment variables.",
    readme:
      "### GitHub Stdio MCP\n\n- **Command**: `npx`\n- **Args**: `-y @modelcontextprotocol/server-github`\n- **Env**: `GITHUB_PERSONAL_ACCESS_TOKEN=ghp_...`",
    config: {
      id: "github-stdio",
      name: "GitHub",
      transport: "stdio",
      command: "npx",
      args: "-y @modelcontextprotocol/server-github",
      cwd: "",
      env: { GITHUB_PERSONAL_ACCESS_TOKEN: "" },
      enabled: true,
    },
  },
];
