import { spawn } from "node:child_process";
import readline from "node:readline";
import os from "node:os";
import path from "node:path";

const PROTOCOL_VERSION = "2025-03-26";
const LEGACY_PROTOCOL_VERSION = "2024-11-05";
const DISCOVER_TIMEOUT_MS = 15000;
const CALL_TIMEOUT_MS = 25000;

const CLIENT_INFO = {
  name: "Antaryami",
  version: "2.0.0",
};

function expandHomePath(p) {
  if (!p || typeof p !== "string") return undefined;
  if (p === "~") return os.homedir();
  if (p.startsWith("~/")) return path.join(os.homedir(), p.slice(2));
  return p;
}

export function validateHttpUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || "").trim());
  } catch {
    throw new Error("Invalid MCP server URL.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http:// and https:// MCP endpoints are allowed.");
  }
  return parsed.toString();
}

function normalizeHeaders(headers) {
  const out = {};
  if (!headers || typeof headers !== "object") return out;
  for (const [k, v] of Object.entries(headers)) {
    if (k && v !== undefined && v !== null && String(k).trim()) {
      out[String(k).trim()] = String(v).trim();
    }
  }
  return out;
}

function parseSseMessages(sseText) {
  const messages = [];
  const blocks = String(sseText || "").split(/\r?\n\r?\n/);
  for (const block of blocks) {
    const lines = block.split(/\r?\n/);
    const dataLines = [];
    for (const line of lines) {
      if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trimStart());
      }
    }
    if (!dataLines.length) continue;
    const payload = dataLines.join("\n").trim();
    if (!payload) continue;
    try {
      messages.push(JSON.parse(payload));
    } catch {}
  }
  return messages;
}

export function normalizeMcpToolOutput(result) {
  if (!result) return { text: "", isError: false, rawContent: [] };
  const isError = Boolean(result.isError);
  const content = Array.isArray(result.content) ? result.content : [];
  if (content.length > 0) {
    const textParts = content
      .map((item) => {
        if (!item) return "";
        if (item.type === "text" && typeof item.text === "string") {
          return item.text;
        }
        if (item.type === "resource" && item.resource) {
          return item.resource.text || item.resource.uri || "";
        }
        if (item.type === "image") {
          return `[Image: ${item.mimeType || "image/png"}]`;
        }
        return JSON.stringify(item);
      })
      .filter(Boolean);
    return {
      text: textParts.join("\n\n").trim() || JSON.stringify(result),
      isError,
      rawContent: content,
    };
  }
  if (typeof result === "string") {
    return { text: result, isError, rawContent: [] };
  }
  return {
    text: JSON.stringify(result, null, 2),
    isError,
    rawContent: [],
  };
}

async function postStreamableRpc(url, customHeaders, rpcBody, sessionId, timeoutMs) {
  const reqHeaders = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    ...normalizeHeaders(customHeaders),
  };
  if (sessionId) {
    reqHeaders["Mcp-Session-Id"] = sessionId;
  }

  const res = await fetch(url, {
    method: "POST",
    headers: reqHeaders,
    body: JSON.stringify(rpcBody),
    signal: AbortSignal.timeout(timeoutMs),
  });

  const nextSessionId = res.headers.get("mcp-session-id") || sessionId || "";
  const contentType = (res.headers.get("content-type") || "").toLowerCase();

  if (res.status === 202 || res.status === 204) {
    return { json: null, sessionId: nextSessionId, status: res.status };
  }

  const rawText = await res.text();
  if (!res.ok) {
    const err = new Error(
      `HTTP ${res.status}${rawText ? `: ${rawText.slice(0, 220)}` : ""}`
    );
    err.httpStatus = res.status;
    throw err;
  }

  if (!rawText.trim()) {
    return { json: null, sessionId: nextSessionId, status: res.status };
  }

  if (contentType.includes("text/event-stream") || rawText.trimStart().startsWith("event:") || rawText.trimStart().startsWith("data:")) {
    const parsed = parseSseMessages(rawText);
    const matching =
      rpcBody.id !== undefined
        ? parsed.find((m) => m.id === rpcBody.id) || parsed[parsed.length - 1]
        : parsed[parsed.length - 1];
    return { json: matching || null, sessionId: nextSessionId, status: res.status };
  }

  return {
    json: JSON.parse(rawText),
    sessionId: nextSessionId,
    status: res.status,
  };
}

async function runLegacySseSession(sseUrl, customHeaders, fn, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const reqHeaders = {
    Accept: "text/event-stream",
    ...normalizeHeaders(customHeaders),
  };

  try {
    const res = await fetch(sseUrl, {
      method: "GET",
      headers: reqHeaders,
      signal: controller.signal,
    });
    if (!res.ok || !res.body) {
      throw new Error(`SSE connect failed (${res.status})`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let currentEvent = "message";
    let currentData = [];
    let postUrl = null;
    const pending = new Map();

    const readLoop = (async () => {
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (line === "") {
              if (currentData.length) {
                const payload = currentData.join("\n").trim();
                if (currentEvent === "endpoint" && !postUrl) {
                  postUrl = new URL(payload, sseUrl).toString();
                } else {
                  try {
                    const msg = JSON.parse(payload);
                    if (msg.id !== undefined && pending.has(msg.id)) {
                      const entry = pending.get(msg.id);
                      pending.delete(msg.id);
                      entry.resolve(msg);
                    }
                  } catch {}
                }
              }
              currentEvent = "message";
              currentData = [];
            } else if (line.startsWith("event:")) {
              currentEvent = line.slice(6).trim();
            } else if (line.startsWith("data:")) {
              currentData.push(line.slice(5).trimStart());
            }
          }
        }
      } catch {}
    })();

    const waitStart = Date.now();
    while (!postUrl && Date.now() - waitStart < 5000) {
      await new Promise((r) => setTimeout(r, 40));
    }
    if (!postUrl) {
      throw new Error("SSE server did not advertise a message endpoint.");
    }

    const sendRpc = async (method, params = {}, isNotification = false) => {
      const id = isNotification ? undefined : Math.floor(Math.random() * 1e9);
      const body = isNotification
        ? { jsonrpc: "2.0", method, ...(params ? { params } : {}) }
        : { jsonrpc: "2.0", id, method, params };

      const waitPromise = isNotification
        ? Promise.resolve(null)
        : new Promise((resolve, reject) => {
            const t = setTimeout(() => {
              pending.delete(id);
              reject(new Error(`Timeout waiting for ${method}`));
            }, timeoutMs);
            pending.set(id, {
              resolve: (val) => {
                clearTimeout(t);
                resolve(val);
              },
            });
          });

      const postRes = await fetch(postUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...normalizeHeaders(customHeaders),
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!postRes.ok) {
        throw new Error(`SSE POST failed (${postRes.status})`);
      }

      if (isNotification) return null;
      const rpcResp = await waitPromise;
      if (rpcResp?.error) {
        throw new Error(rpcResp.error.message || JSON.stringify(rpcResp.error));
      }
      return rpcResp?.result;
    };

    const result = await fn(sendRpc);
    controller.abort();
    await readLoop.catch(() => {});
    return result;
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}

async function runHttpMcpAction(cfg, fn, timeoutMs) {
  const url = validateHttpUrl(cfg.url);
  const headers = cfg.headers || {};

  // Attempt modern Streamable HTTP first (falls back to Legacy SSE on 404/405/400)
  try {
    let sessionId = "";
    const initRes = await postStreamableRpc(
      url,
      headers,
      {
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: {},
          clientInfo: CLIENT_INFO,
        },
      },
      "",
      timeoutMs
    );

    if (initRes.json?.error) {
      throw new Error(initRes.json.error.message || "MCP initialize failed");
    }

    sessionId = initRes.sessionId;
    await postStreamableRpc(
      url,
      headers,
      { jsonrpc: "2.0", method: "notifications/initialized" },
      sessionId,
      5000
    ).catch(() => {});

    let nextId = 2;
    const rpc = async (method, params = {}) => {
      const id = nextId++;
      const res = await postStreamableRpc(
        url,
        headers,
        { jsonrpc: "2.0", id, method, params },
        sessionId,
        timeoutMs
      );
      if (res.json?.error) {
        throw new Error(res.json.error.message || JSON.stringify(res.json.error));
      }
      return res.json?.result;
    };

    const output = await fn(rpc, initRes.json?.result || {}, "http");
    return output;
  } catch (err) {
    const shouldTryLegacySse =
      cfg.transport === "sse" ||
      err?.httpStatus === 404 ||
      err?.httpStatus === 405;
    if (!shouldTryLegacySse) {
      throw err;
    }

    return runLegacySseSession(
      url,
      headers,
      async (sendRpc) => {
        const initResult = await sendRpc("initialize", {
          protocolVersion: LEGACY_PROTOCOL_VERSION,
          capabilities: {},
          clientInfo: CLIENT_INFO,
        });
        await sendRpc("notifications/initialized", undefined, true).catch(
          () => {}
        );
        return fn(
          (method, params) => sendRpc(method, params, false),
          initResult || {},
          "sse"
        );
      },
      timeoutMs
    );
  }
}

function splitCommandArgs(argsInput) {
  if (Array.isArray(argsInput)) {
    return argsInput.map((a) => String(a)).filter(Boolean);
  }
  const str = String(argsInput || "").trim();
  if (!str) return [];
  const out = [];
  let cur = "";
  let quote = null;
  for (const ch of str) {
    if (quote && ch === quote) {
      quote = null;
    } else if (!quote && (ch === '"' || ch === "'")) {
      quote = ch;
    } else if (!quote && /\s/.test(ch)) {
      if (cur) {
        out.push(cur);
        cur = "";
      }
    } else {
      cur += ch;
    }
  }
  if (cur) out.push(cur);
  return out;
}

async function runStdioMcpAction(cfg, fn, timeoutMs) {
  const command = String(cfg.command || "").trim();
  if (!command) {
    throw new Error("Stdio MCP server requires a command.");
  }
  const args = splitCommandArgs(cfg.args);
  const cwd = expandHomePath(cfg.cwd) || process.cwd();
  const env = { ...process.env, ...normalizeHeaders(cfg.env) };

  return new Promise((resolve, reject) => {
    let settled = false;
    const child = spawn(command, args, {
      cwd,
      env,
      stdio: ["pipe", "pipe", "pipe"],
    });

    const stderrChunks = [];
    child.stderr?.on("data", (chunk) => {
      if (stderrChunks.length < 20) stderrChunks.push(chunk.toString());
    });

    const pending = new Map();
    const rl = readline.createInterface({ input: child.stdout });

    const overallTimer = setTimeout(() => {
      cleanup();
      if (!settled) {
        settled = true;
        reject(new Error(`Stdio MCP timeout after ${timeoutMs}ms`));
      }
    }, timeoutMs);

    const cleanup = () => {
      clearTimeout(overallTimer);
      try {
        rl.close();
      } catch {}
      try {
        child.kill("SIGTERM");
      } catch {}
    };

    rl.on("line", (line) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      try {
        const msg = JSON.parse(trimmed);
        if (msg.id !== undefined && pending.has(msg.id)) {
          const entry = pending.get(msg.id);
          pending.delete(msg.id);
          entry.resolve(msg);
        }
      } catch {}
    });

    child.on("error", (err) => {
      cleanup();
      if (!settled) {
        settled = true;
        reject(new Error(`Failed to spawn '${command}': ${err.message}`));
      }
    });

    child.on("exit", (code) => {
      for (const [, entry] of pending) {
        entry.reject(
          new Error(
            `MCP process exited (${code})${
              stderrChunks.length
                ? `: ${stderrChunks.join("").trim().slice(0, 200)}`
                : ""
            }`
          )
        );
      }
      pending.clear();
    });

    let nextId = 1;
    const rpc = (method, params = {}, isNotification = false) => {
      const id = isNotification ? undefined : nextId++;
      const payload = isNotification
        ? { jsonrpc: "2.0", method, ...(params ? { params } : {}) }
        : { jsonrpc: "2.0", id, method, params };

      const waitPromise = isNotification
        ? Promise.resolve(null)
        : new Promise((res, rej) => {
            pending.set(id, { resolve: res, reject: rej });
          });

      child.stdin.write(`${JSON.stringify(payload)}\n`);
      if (isNotification) return Promise.resolve(null);
      return waitPromise.then((resp) => {
        if (resp?.error) {
          throw new Error(resp.error.message || JSON.stringify(resp.error));
        }
        return resp?.result;
      });
    };

    (async () => {
      try {
        const initResult = await rpc("initialize", {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: {},
          clientInfo: CLIENT_INFO,
        });
        await rpc("notifications/initialized", undefined, true);
        const out = await fn(
          (method, params) => rpc(method, params, false),
          initResult || {},
          "stdio"
        );
        cleanup();
        if (!settled) {
          settled = true;
          resolve(out);
        }
      } catch (err) {
        cleanup();
        if (!settled) {
          settled = true;
          reject(err);
        }
      }
    })();
  });
}

async function collectCapabilities(rpc, initResult, transportUsed) {
  const caps = initResult?.capabilities || {};
  const tools = [];
  if (!initResult?.capabilities || caps.tools !== undefined) {
    let cursor = undefined;
    for (let page = 0; page < 5; page += 1) {
      const res = await rpc("tools/list", cursor ? { cursor } : {});
      if (Array.isArray(res?.tools)) {
        tools.push(
          ...res.tools.map((t) => ({
            name: t.name,
            description: t.description || "",
            inputSchema: t.inputSchema || { type: "object", properties: {} },
            enabled: true,
          }))
        );
      }
      if (!res?.nextCursor) break;
      cursor = res.nextCursor;
    }
  }

  let resources = [];
  if (caps.resources) {
    try {
      const rRes = await rpc("resources/list", {});
      if (Array.isArray(rRes?.resources)) {
        resources = rRes.resources.map((r) => ({
          uri: r.uri,
          name: r.name || r.uri,
          description: r.description || "",
          mimeType: r.mimeType || "",
        }));
      }
    } catch {}
  }

  let prompts = [];
  if (caps.prompts) {
    try {
      const pRes = await rpc("prompts/list", {});
      if (Array.isArray(pRes?.prompts)) {
        prompts = pRes.prompts.map((p) => ({
          name: p.name,
          description: p.description || "",
        }));
      }
    } catch {}
  }

  return {
    status: "connected",
    transportUsed,
    protocolVersion: initResult?.protocolVersion || PROTOCOL_VERSION,
    serverInfo: initResult?.serverInfo || {},
    capabilities: initResult?.capabilities || {},
    tools,
    resources,
    prompts,
  };
}

export async function discoverServer(serverConfig) {
  const transport = (serverConfig?.transport || serverConfig?.type || "http").toLowerCase();
  if (transport === "stdio") {
    return runStdioMcpAction(serverConfig, collectCapabilities, DISCOVER_TIMEOUT_MS);
  }
  return runHttpMcpAction(serverConfig, collectCapabilities, DISCOVER_TIMEOUT_MS);
}

export async function callServerTool(serverConfig, toolName, args = {}) {
  const startedAt = Date.now();
  const transport = (serverConfig?.transport || serverConfig?.type || "http").toLowerCase();

  const runner = async (rpc) => {
    const result = await rpc("tools/call", {
      name: toolName,
      arguments: args && typeof args === "object" ? args : {},
    });
    const normalized = normalizeMcpToolOutput(result);
    return {
      ...normalized,
      durationMs: Date.now() - startedAt,
    };
  };

  if (transport === "stdio") {
    return runStdioMcpAction(serverConfig, runner, CALL_TIMEOUT_MS);
  }
  return runHttpMcpAction(serverConfig, runner, CALL_TIMEOUT_MS);
}
