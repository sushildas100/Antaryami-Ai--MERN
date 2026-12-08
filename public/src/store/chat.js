import { createSlice } from "@reduxjs/toolkit";

const inittalState = {
  chats: [],
  newChat: false,
  isLoader: false,
  recentChat: [],
  previousChat: [],
  chatHistoryId: "",
  suggestPrompt: "",
};

const chatSlice = createSlice({
  name: "chat",
  initialState: inittalState,
  reducers: {
    loaderHandler(state) {
      state.isLoader = !state.isLoader;
    },
    newChatHandler(state) {
      state.chats.length > 0 ? (state.newChat = true) : (state.newChat = false);
    },
    replaceChat(state, action) {
      state.chats = action.payload.chats;
    },
    recentChatHandler(state, action) {
      state.recentChat = action.payload.recentChat;
    },
    chatStart(state, action) {
      state.chats.push({
        user: action.payload.useInput.user,
        isLoader: action.payload.useInput.isLoader,
        gemini: action.payload.useInput.gemini,
        toolCalls: action.payload.useInput.toolCalls || [],
        id: Math.random(),
        newChat: true,
      });
    },
    updateLastChatTools(state, action) {
      const last = state.chats[state.chats.length - 1];
      if (!last) return;
      if (action.payload.toolCalls !== undefined) {
        last.toolCalls = action.payload.toolCalls;
      }
      if (action.payload.isLoader !== undefined) {
        last.isLoader = action.payload.isLoader;
      }
      if (action.payload.gemini !== undefined) {
        last.gemini = action.payload.gemini;
      }
    },
    popChat(state) {
      state.chats.pop();
    },
    previousChatHandler(state, action) {
      state.previousChat.push(
        action.payload.previousChat[0],
        action.payload.previousChat[1]
      );
    },
    replacePreviousChat(state, action) {
      state.previousChat = action.payload.previousChat;
    },
    chatHistoryIdHandler(state, action) {
      state.chatHistoryId = action.payload.chatHistoryId;
    },
    suggestPromptHandler(state, action) {
      state.suggestPrompt = action.payload.prompt;
    },
  },
});

export const chatAction = chatSlice.actions;

export default chatSlice.reducer;
