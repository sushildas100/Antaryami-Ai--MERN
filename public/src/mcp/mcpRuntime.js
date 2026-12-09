import { BUILTIN_MCP_SERVERS } from "./mcpPresets";
import { runBuiltinMcpTool } from "./builtinTools";

const SERVER_ENDPOINT = process.env.REACT_APP_SERVER_ENDPOINT || "";

async function directBrowserHttpRpc(url, headers = {}, method, params = {}) {
  const initPayload = {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "AntaryamiWeb", version: "2.0.0" },
    },
  };

  const baseHeaders = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    ...(headers || {}),
  };

  const initRes = await fetch(url, {
    method: "POST",
    headers: baseHeaders,
    body: JSON.stringify(initPayload),
  });
  if (!initRes.ok) {
    throw new Error(`HTTP ${initRes.status} connecting directly to ${url}`);
  }
  const sid = initRes.headers.get("mcp-session-id") || "";
  const reqHeaders = sid ? { ...baseHeaders, "Mcp-Session-Id": sid } : baseHeaders;

  await fetch(url, {
    method: "POST",
    headers: reqHeaders,
    body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
  }).catch(() => {});

  const rpcRes = await fetch(url, {
    method: "POST",
    headers: reqHeaders,
    body: JSON.stringify({ jsonrpc: "2.0", id: 2, method, params }),
  });
  const text = await rpcRes.text();
  if (!rpcRes.ok) {
    throw new Error(`HTTP ${rpcRes.status}: ${text.slice(0, 160)}`);
  }

  let parsed = null;
  if (text.trimStart().startsWith("event:") || text.trimStart().startsWith("data:")) {
    const blocks = text.split(/\r?\n\r?\n/);
    for (const b of blocks) {
      const dataLine = b
        .split(/\r?\n/)
        .filter((l) => l.startsWith("data:"))
        .map((l) => l.slice(5).trimStart())
        .join("\n");
      if (dataLine) {
        try {
          const obj = JSON.parse(dataLine);
          if (obj.id === 2 || !parsed) parsed = obj;
        } catch {}
      }
    }
  } else {
    parsed = JSON.parse(text);
  }

  if (parsed?.error) {
    throw new Error(parsed.error.message || JSON.stringify(parsed.error));
  }
  return parsed?.result;
}

export async function discoverMcpServer(server) {
  if (server.transport === "builtin") {
    const preset = BUILTIN_MCP_SERVERS.find((p) => p.id === server.id);
    return {
      status: "connected",
      transportUsed: "builtin",
      serverInfo: { name: server.name, version: "builtin" },
      tools: (preset?.tools || server.tools || []).map((t) => ({
        ...t,
        enabled: true,
      })),
      resources: [],
      prompts: [],
    };
  }

  if (SERVER_ENDPOINT) {
    let backendResponded = false;
    try {
      const res = await fetch(`${SERVER_ENDPOINT}/gemini/api/mcp/discover`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ server }),
      });
      backendResponded = true;
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || `Discovery failed (${res.status})`);
      }
      return data;
    } catch (err) {
      if (backendResponded || server.transport === "stdio") {
        throw err;
      }
      // Only fall back to direct browser HTTP attempt when backend proxy itself is unreachable
    }
  }

  if (server.transport === "stdio") {
    throw new Error(
      "Local Stdio servers require your Express backend running with REACT_APP_SERVER_ENDPOINT configured."
    );
  }

  const listResult = await directBrowserHttpRpc(
    server.url,
    server.headers,
    "tools/list",
    {}
  );
  return {
    status: "connected",
    transportUsed: "http",
    tools: (listResult?.tools || []).map((t) => ({
      name: t.name,
      description: t.description || "",
      inputSchema: t.inputSchema || { type: "object", properties: {} },
      enabled: true,
    })),
    resources: [],
    prompts: [],
  };
}

export async function executeMcpTool(server, toolName, args = {}, dispatch) {
  const startedAt = Date.now();
  if (!server) {
    throw new Error(`Unknown MCP server for tool "${toolName}".`);
  }

  if (server.transport === "builtin") {
    const output = await runBuiltinMcpTool(server.id, toolName, args, dispatch);
    return {
      output,
      isError: false,
      durationMs: Date.now() - startedAt,
    };
  }

  if (SERVER_ENDPOINT) {
    const res = await fetch(`${SERVER_ENDPOINT}/gemini/api/mcp/call`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ server, toolName, args }),
    });
    const data = await res.json();
    if (!res.ok || data?.isError) {
      throw new Error(data?.text || data?.message || "MCP call failed.");
    }
    return {
      output: data?.text || "",
      isError: false,
      durationMs: data?.durationMs || Date.now() - startedAt,
    };
  }

  if (server.transport === "stdio") {
    throw new Error("Local Stdio execution requires backend server connection.");
  }

  const res = await directBrowserHttpRpc(server.url, server.headers, "tools/call", {
    name: toolName,
    arguments: args || {},
  });
  const textParts = Array.isArray(res?.content)
    ? res.content
        .map((c) => (c?.type === "text" ? c.text : JSON.stringify(c)))
        .filter(Boolean)
    : [];
  return {
    output: textParts.join("\n\n") || JSON.stringify(res),
    isError: Boolean(res?.isError),
    durationMs: Date.now() - startedAt,
  };
}

export function collectActiveGeminiTools(servers = []) {
  const mcpTools = [];
  const mcpServers = [];

  for (const s of servers) {
    if (!s?.enabled) continue;
    const enabledTools = (s.tools || []).filter((t) => t.enabled !== false);
    if (!enabledTools.length) continue;

    mcpServers.push({
      id: s.id,
      name: s.name,
      transport: s.transport,
      url: s.url || "",
      headers: s.headers || {},
      command: s.command || "",
      args: s.args || "",
      cwd: s.cwd || "",
      env: s.env || {},
    });

    for (const t of enabledTools) {
      mcpTools.push({
        serverId: s.id,
        serverName: s.name,
        transport: s.transport,
        toolName: t.name,
        description: t.description || "",
        inputSchema: t.inputSchema || { type: "object", properties: {} },
      });
    }
  }

  return { mcpTools, mcpServers };
}

export function exportMcpConfigJson(servers = []) {
  const mcpServers = {};
  for (const s of servers) {
    if (s.transport === "builtin") continue;
    const key = s.name || s.id;
    if (s.transport === "stdio") {
      mcpServers[key] = {
        command: s.command || "",
        args: Array.isArray(s.args)
          ? s.args
          : String(s.args || "")
              .trim()
              .split(/\s+/)
              .filter(Boolean),
        ...(s.cwd ? { cwd: s.cwd } : {}),
        ...(s.env && Object.keys(s.env).length ? { env: s.env } : {}),
        ...(s.enabled === false ? { disabled: true } : {}),
      };
    } else {
      mcpServers[key] = {
        url: s.url || "",
        transport: s.transport || "http",
        ...(s.headers && Object.keys(s.headers).length ? { headers: s.headers } : {}),
        ...(s.enabled === false ? { disabled: true } : {}),
      };
    }
  }
  return JSON.stringify({ mcpServers }, null, 2);
}

export function parseMcpConfigJson(rawText) {
  const parsed = JSON.parse(rawText);
  const block = parsed?.mcpServers && typeof parsed.mcpServers === "object"
    ? parsed.mcpServers
    : parsed;
  if (!block || typeof block !== "object" || Array.isArray(block)) {
    throw new Error('Expected JSON object with "mcpServers": { ... }');
  }

  const imported = [];
  for (const [name, cfg] of Object.entries(block)) {
    if (!cfg || typeof cfg !== "object") continue;
    const isStdio = Boolean(cfg.command);
    const id = `mcp_${name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`;
    imported.push({
      id,
      name,
      subtitle: isStdio
        ? `Stdio · ${cfg.command}`
        : `Remote · ${cfg.url || ""}`,
      transport: isStdio
        ? "stdio"
        : cfg.transport === "sse"
        ? "sse"
        : "http",
      url: cfg.url || "",
      headers: cfg.headers || {},
      command: cfg.command || "",
      args: Array.isArray(cfg.args) ? cfg.args.join(" ") : cfg.args || "",
      cwd: cfg.cwd || "",
      env: cfg.env || {},
      enabled: cfg.disabled !== true,
      status: "idle",
      tools: [],
    });
  }
  return imported;
}
