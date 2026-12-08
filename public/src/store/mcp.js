import { createSlice } from "@reduxjs/toolkit";
import { BUILTIN_MCP_SERVERS } from "../mcp/mcpPresets";

const SERVERS_STORAGE_KEY = "antaryami_mcp_servers_v1";
const APPROVAL_STORAGE_KEY = "antaryami_mcp_approval_v1";

function loadInitialServers() {
  try {
    const raw = localStorage.getItem(SERVERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {}
  return BUILTIN_MCP_SERVERS;
}

function saveServers(servers) {
  try {
    localStorage.setItem(SERVERS_STORAGE_KEY, JSON.stringify(servers));
  } catch {}
}

function loadApprovalPolicy() {
  try {
    const v = localStorage.getItem(APPROVAL_STORAGE_KEY);
    return v === "ask" ? "ask" : "auto";
  } catch {
    return "auto";
  }
}

const initialState = {
  servers: loadInitialServers(),
  approvalPolicy: loadApprovalPolicy(), // "auto" | "ask"
  isModalOpen: false,
  pendingApproval: null, // { messageId, pendingCalls, continuation, userPrompt, previousChat, chatHistoryId }
};

const mcpSlice = createSlice({
  name: "mcp",
  initialState,
  reducers: {
    toggleModal(state) {
      state.isModalOpen = !state.isModalOpen;
    },
    setModalOpen(state, action) {
      state.isModalOpen = Boolean(action.payload);
    },
    setApprovalPolicy(state, action) {
      state.approvalPolicy = action.payload === "ask" ? "ask" : "auto";
      try {
        localStorage.setItem(APPROVAL_STORAGE_KEY, state.approvalPolicy);
      } catch {}
    },
    upsertServer(state, action) {
      const incoming = action.payload;
      const idx = state.servers.findIndex((s) => s.id === incoming.id);
      if (idx >= 0) {
        state.servers[idx] = { ...state.servers[idx], ...incoming };
      } else {
        state.servers.push(incoming);
      }
      saveServers(state.servers);
    },
    removeServer(state, action) {
      state.servers = state.servers.filter((s) => s.id !== action.payload);
      saveServers(state.servers);
    },
    toggleServerEnabled(state, action) {
      const srv = state.servers.find((s) => s.id === action.payload);
      if (srv) {
        srv.enabled = !srv.enabled;
        saveServers(state.servers);
      }
    },
    toggleToolEnabled(state, action) {
      const { serverId, toolName } = action.payload;
      const srv = state.servers.find((s) => s.id === serverId);
      if (srv && Array.isArray(srv.tools)) {
        const tool = srv.tools.find((t) => t.name === toolName);
        if (tool) {
          tool.enabled = tool.enabled === false;
          saveServers(state.servers);
        }
      }
    },
    setServerDiscoveryState(state, action) {
      const { serverId, status, tools, resources, prompts, error } = action.payload;
      const srv = state.servers.find((s) => s.id === serverId);
      if (!srv) return;
      if (status) srv.status = status;
      srv.lastError = error || "";
      if (Array.isArray(tools)) {
        const prevMap = new Map(
          (srv.tools || []).map((t) => [t.name, t.enabled !== false])
        );
        srv.tools = tools.map((t) => ({
          ...t,
          enabled: prevMap.has(t.name) ? prevMap.get(t.name) : true,
        }));
      }
      if (Array.isArray(resources)) srv.resources = resources;
      if (Array.isArray(prompts)) srv.prompts = prompts;
      saveServers(state.servers);
    },
    mergeRawServers(state, action) {
      const incomingList = Array.isArray(action.payload) ? action.payload : [];
      for (const item of incomingList) {
        const idx = state.servers.findIndex(
          (s) => s.id === item.id || s.name.toLowerCase() === item.name.toLowerCase()
        );
        if (idx >= 0) {
          state.servers[idx] = { ...state.servers[idx], ...item };
        } else {
          state.servers.push(item);
        }
      }
      saveServers(state.servers);
    },
    setPendingApproval(state, action) {
      state.pendingApproval = action.payload || null;
    },
  },
});

export const mcpAction = mcpSlice.actions;

export default mcpSlice.reducer;
