import { callServerTool } from "./mcpClient.js";
import {
  describeToolStep,
  isServerBuiltinWebTool,
  runServerBuiltinWebTool,
} from "./builtinWebTools.js";

const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
const MAX_TOOL_HOPS = 5;

const ALLOWED_TYPES = new Set([
  "STRING",
  "NUMBER",
  "INTEGER",
  "BOOLEAN",
  "ARRAY",
  "OBJECT",
]);

function formatDurationLabel(ms) {
  if (!Number.isFinite(ms) || ms < 1000) {
    return `${Math.max(1, Math.round(ms || 0))}ms`;
  }
  return `${(ms / 1000).toFixed(1)}s`;
}

function summarizeThoughtText(raw = "") {
  const cleaned = String(raw || "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "Analyzed prompt and planned response";
  return cleaned.length > 78 ? `${cleaned.slice(0, 75)}...` : cleaned;
}

function mapGeminiType(rawType) {
  if (Array.isArray(rawType)) {
    const nonNull = rawType.find((t) => t && t !== "null");
    return mapGeminiType(nonNull || "string");
  }
  const upper = String(rawType || "STRING").toUpperCase();
  return ALLOWED_TYPES.has(upper) ? upper : "STRING";
}

export function sanitizeGeminiSchema(schema, depth = 0) {
  if (!schema || typeof schema !== "object" || depth > 6) {
    return { type: "OBJECT", properties: {} };
  }

  let resolved = schema;
  if (Array.isArray(schema.anyOf) && schema.anyOf.length > 0) {
    resolved =
      schema.anyOf.find((s) => s?.type && s.type !== "null") || schema.anyOf[0];
  } else if (Array.isArray(schema.oneOf) && schema.oneOf.length > 0) {
    resolved =
      schema.oneOf.find((s) => s?.type && s.type !== "null") || schema.oneOf[0];
  }

  const type = mapGeminiType(
    resolved.type || (resolved.properties ? "OBJECT" : "STRING")
  );
  const out = { type };

  if (resolved.description) {
    out.description = String(resolved.description).slice(0, 400);
  }

  if (Array.isArray(resolved.enum) && resolved.enum.length > 0) {
    out.enum = resolved.enum.map((v) => String(v));
  }

  if (type === "OBJECT") {
    const props = {};
    if (resolved.properties && typeof resolved.properties === "object") {
      for (const [key, val] of Object.entries(resolved.properties)) {
        props[key] = sanitizeGeminiSchema(val, depth + 1);
      }
    }
    out.properties = props;
    if (Array.isArray(resolved.required)) {
      const validReq = resolved.required.filter((r) => props[r] !== undefined);
      if (validReq.length > 0) out.required = validReq;
    }
  } else if (type === "ARRAY") {
    out.items = resolved.items
      ? sanitizeGeminiSchema(resolved.items, depth + 1)
      : { type: "STRING" };
  }

  return out;
}

function makeFunctionName(serverId, toolName, usedNames) {
  const cleanServer = String(serverId || "mcp")
    .replace(/[^a-zA-Z0-9_]/g, "_")
    .slice(0, 20);
  const cleanTool = String(toolName || "tool")
    .replace(/[^a-zA-Z0-9_]/g, "_")
    .slice(0, 38);
  let candidate = `${cleanServer}__${cleanTool}`;
  if (!/^[a-zA-Z_]/.test(candidate)) candidate = `t_${candidate}`;
  candidate = candidate.slice(0, 62);
  let suffix = 1;
  const base = candidate;
  while (usedNames.has(candidate)) {
    candidate = `${base.slice(0, 58)}_${suffix++}`;
  }
  usedNames.add(candidate);
  return candidate;
}

function buildToolRegistry(mcpTools = [], mcpServers = []) {
  const serverMap = new Map();
  for (const s of mcpServers) {
    if (s?.id) serverMap.set(s.id, s);
  }

  const usedNames = new Set();
  const declarations = [];
  const fnLookup = new Map();

  for (const item of mcpTools) {
    if (!item?.toolName) continue;
    const fnName = makeFunctionName(item.serverId, item.toolName, usedNames);
    const server = serverMap.get(item.serverId) || null;
    fnLookup.set(fnName, {
      fnName,
      serverId: item.serverId,
      serverName: item.serverName || server?.name || item.serverId,
      transport: item.transport || server?.transport || "builtin",
      toolName: item.toolName,
      server,
    });

    declarations.push({
      name: fnName,
      description:
        `[${item.serverName || item.serverId}] ${item.description || item.toolName}`.slice(
          0,
          500
        ),
      parameters: sanitizeGeminiSchema(item.inputSchema),
    });
  }

  return { declarations, fnLookup };
}

function normalizeHistoryToV1Beta(history = []) {
  return history.map((msg) => ({
    role: msg.role === "model" ? "model" : "user",
    parts: Array.isArray(msg.parts)
      ? msg.parts
      : [{ text: String(msg.parts ?? "") }],
  }));
}

export function buildMcpSystemInstruction(now = new Date()) {
  const todayIso = now.toISOString().slice(0, 10);
  return [
    "You are Antaryami, created by Sushil Kumar Das.",
    `Today's date is ${todayIso}.`,
    "You have MCP tools attached. Be fast, decisive, accurate, and efficient:",
    "1. Only invoke tools when live data, lookup verification, calculations, time/weather, notes, theme changes, Beep reactions, or external MCP services are genuinely needed.",
    "2. CRITICAL ACCURACY RULE: Your internal pretraining memory is outdated for current officeholders, recent elections, recent events, sports results, and live facts after your knowledge cutoff. Whenever wikipedia_search or another tool returns Current Infobox Facts (such as 'incumbent', 'incumbent_since', 'officeholder', 'leader_name') or recent Search snippets, ALWAYS trust the live tool output over your prior memory—even if it contradicts who held office earlier.",
    "3. When using wikipedia_search, issue ONE clear, direct search query (e.g., 'Chief Minister of Odisha' rather than chaining multiple redundant searches). Wikipedia returns live Infobox facts, ranked snippets, and extracts together in one call.",
    "4. When multiple distinct facts are requested, invoke independent tool calls together in parallel in a single turn.",
    "5. Give a clear, direct final answer as soon as you have the facts.",
  ].join("\n");
}

async function callGeminiV1Beta({ apiKey, contents, declarations, useThinking = true }) {
  const payload = {
    contents,
    systemInstruction: {
      parts: [
        {
          text: buildMcpSystemInstruction(),
        },
      ],
    },
    generationConfig: useThinking
      ? {
          temperature: 0.4,
          thinkingConfig: {
            thinkingBudget: 512,
            includeThoughts: true,
          },
        }
      : {
          temperature: 0.4,
        },
  };

  if (declarations.length > 0) {
    payload.tools = [{ functionDeclarations: declarations }];
  }

  const res = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(45000),
  });

  const data = await res.json();
  if (!res.ok || data?.error) {
    const msg = data?.error?.message || `Gemini API error (${res.status})`;
    if (useThinking && res.status === 400 && /thinking/i.test(msg)) {
      return callGeminiV1Beta({
        apiKey,
        contents,
        declarations,
        useThinking: false,
      });
    }
    const err = new Error(msg);
    err.statusCode = res.status || 500;
    throw err;
  }
  return data;
}

function stableArgsKey(fnName, args = {}) {
  const keys = Object.keys(args || {}).sort();
  const ordered = {};
  for (const k of keys) ordered[k] = args[k];
  return `${fnName}:${JSON.stringify(ordered)}`;
}

export async function runGeminiWithMcp({
  apiKey,
  history,
  query,
  mcpTools = [],
  mcpServers = [],
  approvalPolicy = "auto",
  toolContinuation = null,
  onProgress = null,
}) {
  const { declarations, fnLookup } = buildToolRegistry(mcpTools, mcpServers);
  const turnCache = new Map();

  let contents;
  let trace;

  if (toolContinuation && Array.isArray(toolContinuation.contents)) {
    contents = [...toolContinuation.contents];
    trace = Array.isArray(toolContinuation.trace)
      ? [...toolContinuation.trace]
      : [];

    if (
      Array.isArray(toolContinuation.responses) &&
      toolContinuation.responses.length > 0
    ) {
      contents.push({
        role: "user",
        parts: toolContinuation.responses.map((r) => ({
          functionResponse: {
            name: r.fnName,
            response: {
              output: r.error ? `Error: ${r.error}` : r.output || "Done",
            },
          },
        })),
      });

      for (const r of toolContinuation.responses) {
        const metaDesc = describeToolStep(
          r.serverId,
          r.serverName,
          r.toolName,
          r.args
        );
        trace.push({
          id: r.id || `${r.fnName}_${Date.now()}`,
          fnName: r.fnName,
          serverId: r.serverId,
          serverName: r.serverName,
          toolName: r.toolName,
          kind: r.kind || metaDesc.kind,
          actionLabel: r.actionLabel || metaDesc.actionLabel,
          argPreview: r.argPreview ?? metaDesc.argPreview,
          args: r.args || {},
          status: r.rejected ? "rejected" : r.error ? "error" : "done",
          output: r.output || "",
          error: r.error || "",
          durationMs: r.durationMs || 0,
        });
      }
      onProgress?.([...trace]);
    }
  } else {
    contents = [
      ...normalizeHistoryToV1Beta(history),
      { role: "user", parts: [{ text: query }] },
    ];
    trace = [];
  }

  for (let hop = 0; hop < MAX_TOOL_HOPS; hop += 1) {
    const hopStartedAt = Date.now();
    const response = await callGeminiV1Beta({ apiKey, contents, declarations });
    const hopDurationMs = Date.now() - hopStartedAt;
    const candidate = response?.candidates?.[0];
    const parts = candidate?.content?.parts || [];

    const thoughtText = parts
      .filter((p) => p?.thought === true && typeof p?.text === "string")
      .map((p) => p.text)
      .join("\n")
      .trim();

    if (thoughtText) {
      trace.push({
        id: `thought_${hop}_${Date.now()}`,
        fnName: "thought",
        serverId: "gemini-2.5",
        serverName: "Gemini 2.5",
        toolName: "thought",
        kind: "thought",
        actionLabel: `Thought for ${formatDurationLabel(hopDurationMs)}`,
        argPreview: summarizeThoughtText(thoughtText),
        args: {},
        status: "done",
        output: thoughtText,
        error: "",
        durationMs: hopDurationMs,
      });
      onProgress?.([...trace]);
    }

    const fnCalls = parts.filter((p) => p?.functionCall);

    if (fnCalls.length === 0) {
      const finalText = parts
        .filter((p) => typeof p?.text === "string" && p?.thought !== true)
        .map((p) => p.text)
        .join("\n")
        .trim();

      return {
        done: true,
        text: finalText || "Completed.",
        toolCalls: trace,
      };
    }

    // Preserve exact model message (including thoughtSignature when returned by Gemini 2.5)
    contents.push({
      role: "model",
      parts,
    });

    const canExecuteOnServer = (meta) => {
      if (!meta || approvalPolicy === "ask") return false;
      if (isServerBuiltinWebTool(meta.serverId, meta.toolName)) return true;
      return Boolean(meta.server && meta.transport !== "builtin");
    };

    const needsClientOrApproval = fnCalls.some(
      (part) => !canExecuteOnServer(fnLookup.get(part.functionCall.name))
    );

    if (needsClientOrApproval) {
      const pendingCalls = fnCalls.map((part, idx) => {
        const meta = fnLookup.get(part.functionCall.name);
        const args = part.functionCall.args || {};
        const metaDesc = describeToolStep(
          meta?.serverId || "unknown",
          meta?.serverName || "MCP",
          meta?.toolName || part.functionCall.name,
          args
        );
        return {
          id: `${part.functionCall.name}_${hop}_${idx}_${Date.now()}`,
          fnName: part.functionCall.name,
          serverId: meta?.serverId || "unknown",
          serverName: meta?.serverName || "MCP",
          transport: meta?.transport || "builtin",
          toolName: meta?.toolName || part.functionCall.name,
          kind: metaDesc.kind,
          actionLabel: metaDesc.actionLabel,
          argPreview: metaDesc.argPreview,
          args,
        };
      });

      return {
        done: false,
        pendingCalls,
        continuation: {
          contents,
          trace,
        },
        toolCalls: trace,
      };
    }

    // Build initial running entries so SSE UI displays them live
    const runningEntries = fnCalls.map((part, idx) => {
      const fnName = part.functionCall.name;
      const args = part.functionCall.args || {};
      const meta = fnLookup.get(fnName);
      const metaDesc = describeToolStep(
        meta?.serverId || "unknown",
        meta?.serverName || "MCP",
        meta?.toolName || fnName,
        args
      );
      return {
        id: `${fnName}_${hop}_${idx}_${Date.now()}`,
        fnName,
        serverId: meta?.serverId || "unknown",
        serverName: meta?.serverName || "MCP",
        toolName: meta?.toolName || fnName,
        kind: metaDesc.kind,
        actionLabel: metaDesc.actionLabel,
        argPreview: metaDesc.argPreview,
        args,
        status: "running",
        output: "",
        error: "",
        durationMs: 0,
      };
    });
    onProgress?.([...trace, ...runningEntries]);

    // Execute all server-side calls (web builtins + HTTP/SSE/Stdio MCPs) cleanly in parallel
    const settled = await Promise.all(
      fnCalls.map(async (part, idx) => {
        const base = runningEntries[idx];
        const meta = fnLookup.get(base.fnName);
        const cacheKey = stableArgsKey(base.fnName, base.args);

        if (turnCache.has(cacheKey)) {
          const cached = turnCache.get(cacheKey);
          return {
            ...base,
            status: cached.isError ? "error" : "done",
            output: cached.text,
            error: cached.isError ? cached.text : "",
            durationMs: 1,
          };
        }

        try {
          let result;
          if (isServerBuiltinWebTool(meta.serverId, meta.toolName)) {
            result = await runServerBuiltinWebTool(meta.toolName, base.args);
          } else if (meta?.server) {
            result = await callServerTool(meta.server, meta.toolName, base.args);
          } else {
            throw new Error("MCP server configuration missing.");
          }
          turnCache.set(cacheKey, result);
          return {
            ...base,
            status: result.isError ? "error" : "done",
            output: result.text,
            error: result.isError ? result.text : "",
            durationMs: result.durationMs,
          };
        } catch (err) {
          return {
            ...base,
            status: "error",
            output: "",
            error: err?.message || "MCP call failed.",
            durationMs: 0,
          };
        }
      })
    );

    trace.push(...settled);
    onProgress?.([...trace]);

    contents.push({
      role: "user",
      parts: settled.map((item) => ({
        functionResponse: {
          name: item.fnName,
          response: {
            output: item.error ? `Error: ${item.error}` : item.output || "Done",
          },
        },
      })),
    });
  }

  return {
    done: true,
    text: "Reached maximum tool execution steps. Please refine your request.",
    toolCalls: trace,
  };
}
