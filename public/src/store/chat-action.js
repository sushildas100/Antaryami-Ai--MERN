import { chatAction } from "./chat";
import { userAction } from "./user";
import { mcpAction } from "./mcp";
import {
  collectActiveGeminiTools,
  executeMcpTool,
} from "../mcp/mcpRuntime";

const SERVER_ENDPOINT = process.env.REACT_APP_SERVER_ENDPOINT;

export const getRecentChat = () => {
  return (dispatch) => {
    const url = `${SERVER_ENDPOINT}/gemini/api/getchathistory`;

    fetch(url, {
      method: "GET",
      credentials: "include",
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("server error");
        }

        return response.json();
      })
      .then((data) => {
        dispatch(
          chatAction.recentChatHandler({ recentChat: data.chatHistory })
        );
        dispatch(userAction.setLocation({ location: data.location }));
      })
      .catch((err) => {
        console.log(err);
      });
  };
};

async function postChatTurn({
  query,
  previousChat,
  chatHistoryId,
  mcpTools,
  mcpServers,
  approvalPolicy,
  toolContinuation,
  onTraceUpdate,
}) {
  const apiKey = process.env.REACT_APP_GEMINI_KEY;
  const url = `${SERVER_ENDPOINT}/gemini/api/chat`;
  const wantsStream = mcpTools.length > 0 || Boolean(toolContinuation);

  const fetchOpts = {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-Api-Key": apiKey,
    },
    body: JSON.stringify({
      userInput: query,
      previousChat,
      chatHistoryId,
      mcpTools,
      mcpServers,
      approvalPolicy,
      ...(wantsStream ? { stream: true } : {}),
      ...(toolContinuation ? { toolContinuation } : {}),
    }),
  };

  let response;
  try {
    response = await fetch(url, fetchOpts);
  } catch (err) {
    // Retry once on transient connection/preflight drop (e.g. cold Render wake-up)
    if (!toolContinuation && err instanceof TypeError) {
      await new Promise((r) => setTimeout(r, 450));
      response = await fetch(url, fetchOpts);
    } else {
      throw err;
    }
  }

  if (!response.ok) {
    const error = new Error(`Server Error: ${response.status}`);
    error.statusCode = response.status;
    throw error;
  }

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/event-stream") || !response.body) {
    return response.json();
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalData = null;

  const processBlock = (block) => {
    const dataLines = block
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trimStart());
    if (!dataLines.length) return;

    const raw = dataLines.join("\n").trim();
    if (!raw) return;

    const evt = JSON.parse(raw);
    if (evt.type === "trace" && Array.isArray(evt.toolCalls)) {
      onTraceUpdate?.(evt.toolCalls);
    } else if (evt.type === "tool_action" || evt.type === "final") {
      finalData = evt;
    } else if (evt.type === "error") {
      const err = new Error(evt.message || "MCP execution error");
      err.statusCode = evt.statusCode || 500;
      throw err;
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (value) {
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() || "";
      for (const block of blocks) {
        processBlock(block);
      }
    }
    if (done) break;
  }

  if (buffer.trim()) {
    processBlock(buffer);
  }

  if (!finalData) {
    throw new Error("Stream closed without response payload.");
  }
  return finalData;
}

async function runToolTurnLoop({
  dispatch,
  getState,
  query,
  previousChat,
  chatHistoryId,
  initialContinuation,
  approvalOverride,
}) {
  const mcpState = getState().mcp || { servers: [], approvalPolicy: "auto" };
  const servers = mcpState.servers || [];
  const approvalPolicy = approvalOverride || mcpState.approvalPolicy || "auto";
  const { mcpTools, mcpServers } = collectActiveGeminiTools(servers);

  let continuation = initialContinuation || null;

  for (let round = 0; round < 6; round += 1) {
    const data = await postChatTurn({
      query,
      previousChat,
      chatHistoryId,
      mcpTools,
      mcpServers,
      approvalPolicy,
      toolContinuation: continuation,
      onTraceUpdate: (liveTrace) =>
        dispatch(chatAction.updateLastChatTools({ toolCalls: liveTrace })),
    });

    if (!data?.requiresToolAction) {
      return data;
    }

    const serverMap = new Map(servers.map((s) => [s.id, s]));
    const priorTrace = Array.isArray(data.toolCalls) ? data.toolCalls : [];
    const pendingCalls = Array.isArray(data.pendingCalls)
      ? data.pendingCalls
      : [];

    if (approvalPolicy === "ask" && approvalOverride !== "auto") {
      const approvalCards = [
        ...priorTrace,
        ...pendingCalls.map((c) => ({
          ...c,
          status: "approval",
          output: "",
        })),
      ];
      dispatch(
        chatAction.updateLastChatTools({
          toolCalls: approvalCards,
          isLoader: "approval",
        })
      );
      dispatch(
        mcpAction.setPendingApproval({
          query,
          previousChat,
          chatHistoryId,
          pendingCalls,
          continuation: data.continuation,
          priorTrace,
        })
      );
      return null;
    }

    // Show live running states for pending tool calls
    const runningTrace = [
      ...priorTrace,
      ...pendingCalls.map((c) => ({
        ...c,
        status: "running",
        output: "",
      })),
    ];
    dispatch(chatAction.updateLastChatTools({ toolCalls: runningTrace }));

    const responses = await Promise.all(
      pendingCalls.map(async (call) => {
        const srv = serverMap.get(call.serverId);
        try {
          const result = await executeMcpTool(
            srv,
            call.toolName,
            call.args,
            dispatch
          );
          return {
            id: call.id,
            fnName: call.fnName,
            serverId: call.serverId,
            serverName: call.serverName,
            toolName: call.toolName,
            kind: call.kind,
            actionLabel: call.actionLabel,
            argPreview: call.argPreview,
            args: call.args,
            output: result.output,
            error: result.isError ? result.output : "",
            durationMs: result.durationMs,
          };
        } catch (err) {
          return {
            id: call.id,
            fnName: call.fnName,
            serverId: call.serverId,
            serverName: call.serverName,
            toolName: call.toolName,
            kind: call.kind,
            actionLabel: call.actionLabel,
            argPreview: call.argPreview,
            args: call.args,
            output: "",
            error: err?.message || "MCP execution failed",
            durationMs: 0,
          };
        }
      })
    );

    const completedCards = [
      ...priorTrace,
      ...responses.map((r) => ({
        ...r,
        status: r.error ? "error" : "done",
      })),
    ];
    dispatch(chatAction.updateLastChatTools({ toolCalls: completedCards }));

    continuation = {
      ...data.continuation,
      responses,
    };
    // Clear one-time auto override after executing approved batch
    approvalOverride = null;
  }

  throw new Error("Exceeded maximum MCP tool steps.");
}

function finalizeChatSuccess(dispatch, query, chatHistoryId, data) {
  dispatch(
    chatAction.previousChatHandler({
      previousChat: [
        { role: "user", parts: data.user },
        { role: "model", parts: data.gemini },
      ],
    })
  );
  dispatch(chatAction.popChat());
  dispatch(
    chatAction.chatStart({
      useInput: {
        user: data.user,
        gemini: data.gemini,
        toolCalls: data.toolCalls || [],
        isLoader: "no",
      },
    })
  );
  if (!chatHistoryId || chatHistoryId.length < 2) {
    dispatch(getRecentChat());
  }
  dispatch(chatAction.newChatHandler());
  dispatch(
    chatAction.chatHistoryIdHandler({ chatHistoryId: data.chatHistoryId })
  );
}

function finalizeChatError(dispatch, userPrompt, err) {
  const statusCode = err?.statusCode || 500;
  dispatch(chatAction.popChat());
  dispatch(
    chatAction.chatStart({
      useInput: {
        user: userPrompt,
        gemini:
          statusCode === 429
            ? "<span>Rate Limit Exceeded. Please wait for one hour before trying again or sign in to enjoy unlimited access for your questions. Thank you for your patience.</span>"
            : "<span>Oops! Something went wrong on our end. Please refresh the page and try again. If the issue persists, please contact us for assistance.</span>",
        isLoader: "no",
      },
    })
  );
  dispatch(chatAction.newChatHandler());
}

export const sendChatData = (useInput) => {
  return async (dispatch, getState) => {
    dispatch(mcpAction.setPendingApproval(null));
    dispatch(chatAction.chatStart({ useInput }));

    try {
      const data = await runToolTurnLoop({
        dispatch,
        getState,
        query: useInput.user,
        previousChat: useInput.previousChat,
        chatHistoryId: useInput.chatHistoryId,
      });
      if (!data) return; // Paused waiting for human approval
      finalizeChatSuccess(dispatch, useInput.user, useInput.chatHistoryId, data);
    } catch (err) {
      finalizeChatError(dispatch, useInput.user, err);
    }
  };
};

export const resolvePendingMcpApproval = (approved) => {
  return async (dispatch, getState) => {
    const pending = getState().mcp?.pendingApproval;
    if (!pending) return;

    dispatch(mcpAction.setPendingApproval(null));
    const servers = getState().mcp?.servers || [];
    const serverMap = new Map(servers.map((s) => [s.id, s]));

    if (!approved) {
      const rejectedResponses = pending.pendingCalls.map((call) => ({
        id: call.id,
        fnName: call.fnName,
        serverId: call.serverId,
        serverName: call.serverName,
        toolName: call.toolName,
        kind: call.kind,
        actionLabel: call.actionLabel,
        argPreview: call.argPreview,
        args: call.args,
        rejected: true,
        output: "",
        error: "Rejected by user.",
        durationMs: 0,
      }));

      dispatch(
        chatAction.updateLastChatTools({
          isLoader: "yes",
          toolCalls: [
            ...(pending.priorTrace || []),
            ...rejectedResponses.map((r) => ({ ...r, status: "rejected" })),
          ],
        })
      );

      try {
        const data = await runToolTurnLoop({
          dispatch,
          getState,
          query: pending.query,
          previousChat: pending.previousChat,
          chatHistoryId: pending.chatHistoryId,
          initialContinuation: {
            ...pending.continuation,
            responses: rejectedResponses,
          },
          approvalOverride: "auto",
        });
        if (data) {
          finalizeChatSuccess(dispatch, pending.query, pending.chatHistoryId, data);
        }
      } catch (err) {
        finalizeChatError(dispatch, pending.query, err);
      }
      return;
    }

    dispatch(
      chatAction.updateLastChatTools({
        isLoader: "yes",
        toolCalls: [
          ...(pending.priorTrace || []),
          ...pending.pendingCalls.map((c) => ({ ...c, status: "running" })),
        ],
      })
    );

    const responses = await Promise.all(
      pending.pendingCalls.map(async (call) => {
        const srv = serverMap.get(call.serverId);
        try {
          const result = await executeMcpTool(
            srv,
            call.toolName,
            call.args,
            dispatch
          );
          return {
            id: call.id,
            fnName: call.fnName,
            serverId: call.serverId,
            serverName: call.serverName,
            toolName: call.toolName,
            kind: call.kind,
            actionLabel: call.actionLabel,
            argPreview: call.argPreview,
            args: call.args,
            output: result.output,
            error: result.isError ? result.output : "",
            durationMs: result.durationMs,
          };
        } catch (err) {
          return {
            id: call.id,
            fnName: call.fnName,
            serverId: call.serverId,
            serverName: call.serverName,
            toolName: call.toolName,
            kind: call.kind,
            actionLabel: call.actionLabel,
            argPreview: call.argPreview,
            args: call.args,
            output: "",
            error: err?.message || "MCP execution failed",
            durationMs: 0,
          };
        }
      })
    );

    try {
      const data = await runToolTurnLoop({
        dispatch,
        getState,
        query: pending.query,
        previousChat: pending.previousChat,
        chatHistoryId: pending.chatHistoryId,
        initialContinuation: {
          ...pending.continuation,
          responses,
        },
        approvalOverride: "auto",
      });
      if (data) {
        finalizeChatSuccess(dispatch, pending.query, pending.chatHistoryId, data);
      }
    } catch (err) {
      finalizeChatError(dispatch, pending.query, err);
    }
  };
};

export const getChat = (chatHistoryId) => {
  return (dispatch) => {
    dispatch(chatAction.loaderHandler());
    const url = `${SERVER_ENDPOINT}/gemini/api/chatdata`;

    fetch(url, {
      method: "POST",
      body: JSON.stringify({ chatHistoryId }),
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("server error");
        }
        return response.json();
      })
      .then((data) => {
        dispatch(chatAction.loaderHandler());
        const previousChat = data.chats.flatMap((c) => [
          { role: "user", parts: c.message.user },
          { role: "model", parts: c.message.gemini },
        ]);

        const chats = data.chats.map((c) => {
          return {
            user: c.message.user,
            gemini: c.message.gemini,
            toolCalls: c.message.toolCalls || [],
            id: c._id,
            isLoader: "no",
          };
        });

        const nextHistoryId = data.chatHistory;

        dispatch(chatAction.replacePreviousChat({ previousChat }));
        dispatch(chatAction.replaceChat({ chats }));
        dispatch(chatAction.chatHistoryIdHandler({ chatHistoryId: nextHistoryId }));
        dispatch(chatAction.newChatHandler());
      })
      .catch((err) => {
        console.log(err);
        dispatch(
          chatAction.replaceChat({
            chats: [
              {
                error: true,
                user: "Hi, is there any issue ? ",
                gemini: "",
                id: 34356556565,
                isLoader: "Oops! I coudn't find you chat history",
              },
            ],
          })
        );
        dispatch(chatAction.loaderHandler());
        dispatch(chatAction.chatHistoryIdHandler({ chatHistoryId }));
      });
  };
};
