import { callServerTool } from "./mcpClient.js";

const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
const MAX_TOOL_HOPS = 6;

const ALLOWED_TYPES = new Set([
  "STRING",
  "NUMBER",
  "INTEGER",
  "BOOLEAN",
  "ARRAY",
  "OBJECT",
]);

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

async function callGeminiV1Beta({ apiKey, contents, declarations }) {
  const payload = {
    contents,
    systemInstruction: {
      parts: [
        {
          text: "You are Antaryami, created by Sushil Kumar Das. You have active MCP tools attached. When a user request benefits from live data, notes, calculations, themes, mascot reactions, documentation, or connected external services, invoke the appropriate MCP function call and summarize tool results clearly in your final response.",
        },
      ],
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
    const err = new Error(
      data?.error?.message || `Gemini API error (${res.status})`
    );
    err.statusCode = res.status || 500;
    throw err;
  }
  return data;
}

export async function runGeminiWithMcp({
  apiKey,
  history,
  query,
  mcpTools = [],
  mcpServers = [],
  approvalPolicy = "auto",
  toolContinuation = null,
}) {
  const { declarations, fnLookup } = buildToolRegistry(mcpTools, mcpServers);

  let contents;
  let trace;

  if (toolContinuation && Array.isArray(toolContinuation.contents)) {
    contents = [...toolContinuation.contents];
    trace = Array.isArray(toolContinuation.trace)
      ? [...toolContinuation.trace]
      : [];

    if (Array.isArray(toolContinuation.responses) && toolContinuation.responses.length > 0) {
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
        trace.push({
          id: r.id || `${r.fnName}_${Date.now()}`,
          fnName: r.fnName,
          serverId: r.serverId,
          serverName: r.serverName,
          toolName: r.toolName,
          args: r.args || {},
          status: r.rejected ? "rejected" : r.error ? "error" : "done",
          output: r.output || "",
          error: r.error || "",
          durationMs: r.durationMs || 0,
        });
      }
    }
  } else {
    contents = [
      ...normalizeHistoryToV1Beta(history),
      { role: "user", parts: [{ text: query }] },
    ];
    trace = [];
  }

  for (let hop = 0; hop < MAX_TOOL_HOPS; hop += 1) {
    const response = await callGeminiV1Beta({ apiKey, contents, declarations });
    const candidate = response?.candidates?.[0];
    const parts = candidate?.content?.parts || [];
    const fnCalls = parts.filter((p) => p?.functionCall);

    if (fnCalls.length === 0) {
      const finalText = parts
        .filter((p) => typeof p?.text === "string")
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

    const needsClientExecutionOrApproval = fnCalls.some((part) => {
      const meta = fnLookup.get(part.functionCall.name);
      if (!meta) return true;
      if (meta.transport === "builtin") return true;
      if (approvalPolicy === "ask") return true;
      return false;
    });

    if (needsClientExecutionOrApproval) {
      const pendingCalls = fnCalls.map((part, idx) => {
        const meta = fnLookup.get(part.functionCall.name);
        return {
          id: `${part.functionCall.name}_${hop}_${idx}_${Date.now()}`,
          fnName: part.functionCall.name,
          serverId: meta?.serverId || "unknown",
          serverName: meta?.serverName || "MCP",
          transport: meta?.transport || "builtin",
          toolName: meta?.toolName || part.functionCall.name,
          args: part.functionCall.args || {},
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

    // Execute all server-side MCP calls cleanly in parallel
    const settled = await Promise.all(
      fnCalls.map(async (part, idx) => {
        const fnName = part.functionCall.name;
        const args = part.functionCall.args || {};
        const meta = fnLookup.get(fnName);
        const callId = `${fnName}_${hop}_${idx}_${Date.now()}`;

        if (!meta?.server) {
          return {
            id: callId,
            fnName,
            serverId: meta?.serverId || "unknown",
            serverName: meta?.serverName || "MCP",
            toolName: meta?.toolName || fnName,
            args,
            status: "error",
            output: "",
            error: "MCP server configuration missing.",
            durationMs: 0,
          };
        }

        try {
          const result = await callServerTool(meta.server, meta.toolName, args);
          return {
            id: callId,
            fnName,
            serverId: meta.serverId,
            serverName: meta.serverName,
            toolName: meta.toolName,
            args,
            status: result.isError ? "error" : "done",
            output: result.text,
            error: result.isError ? result.text : "",
            durationMs: result.durationMs,
          };
        } catch (err) {
          return {
            id: callId,
            fnName,
            serverId: meta.serverId,
            serverName: meta.serverName,
            toolName: meta.toolName,
            args,
            status: "error",
            output: "",
            error: err?.message || "MCP call failed.",
            durationMs: 0,
          };
        }
      })
    );

    trace.push(...settled);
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
