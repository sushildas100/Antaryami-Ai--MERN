// import { user } from "../model/user.js";
// import { chat } from "../model/chat.js";
// import { chatHistory } from "../model/chatHistory.js";
// import { GoogleGenerativeAI } from "@google/generative-ai";
// import { Error } from "mongoose";

// export const getGeminiHome = (req, res, next) => {
//   res.status(200).json({ message: "Welcome to Antaryami Ai Api" });
// };

// // post gemini data add to db condition

// // if chatHistoryId -> check old chatHistory else create new chatHistory

// // if chatHistoryId -> push old chat -> create new chat

// // add chat to chatHistory only first one

// // add chatHistory to user


// let b = 0;

// export const postGemini = async (req, res, next) => {
//   const clientApikey = String(req.headers["x-api-key"]);
//   const serverSideClientApiKey = String(process.env.CLIENT_API_KEY);

//   if (clientApikey !== serverSideClientApiKey) {
//     const error = new Error("Invalid Api Key");
//     error.statusCode = 401;
//     error.data = "Invalid Api Key";
//     return next(error);
//   }
//   const query = String(req.body.userInput);
//   const previousChat = req.body.previousChat;
//   const chatHistoryId = req.body.chatHistoryId;

//   let history = [
//     {
//       role: "user",
//       parts: "Hello, who are you.",
//     },
//     {
//       role: "model",
//       parts: "I am Antaryami, a large language model, made by Sushil Kumar Das.",
//     },

//     {
//       role: "user",
//       parts: "who made you.",
//     },
//     {
//       role: "model",
//       parts: "I am created by Sushil Kumar Das.",
//     },

//   ];
  

//   if (previousChat.length > 0) history = [...history, ...previousChat];

//   const genAi = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

//   const model = genAi.getGenerativeModel({ model: "gemini-pro" });

//   const chats = model.startChat({
//     history: history,
//   });

//   let text;
//   let newChatHistoryId;
//   let chatId;

//   chats
//     .sendMessage(query)
//     .then((result) => {
//       return result.response;
//     })
//     .then((response) => {
//       text = response.text();

//       if (text.length < 5) {
//         const error = new Error("result not found");
//         error.statusCode = 403;
//         throw error;
//       }

//       if (chatHistoryId.length < 5) {
//         const newChatHistory = new chatHistory({
//           user: req.user._id,
//           title: query,
//         });

//         return newChatHistory.save();
//       } else {
//         return chatHistory.findById(chatHistoryId);
//       }
//     })
//     .then((chatHistory) => {
//       if (!chatHistory) {
//         const error = new Error("Chat History not found");
//         error.statusCode = 403;
//         throw error;
//       }

//       newChatHistoryId = chatHistory._id;

//       if (chatHistoryId.length < 5) {
//         const newChat = new chat({
//           chatHistory: newChatHistoryId,
//           messages: [
//             {
//               sender: req.user._id,
//               message: {
//                 user: query,
//                 gemini: text,
//               },
//             },
//           ],
//         });

//         return newChat.save();
//       } else {
//         return chat
//           .findOne({ chatHistory: chatHistory._id })
//           .then((chatData) => {
//             if (!chatData) {
//               const error = new Error("no chat found");
//               error.statusCode = 403;
//               throw error;
//             }

//             chatData.messages.push({
//               sender: req.user._id,
//               message: {
//                 user: query,
//                 gemini: text,
//               },
//             });

//             return chatData.save();
//           });
//       }
//     })
//     .then((result) => {
//       chatId = result._id;

//       if (!result) {
//         throw new Error("Server Error");
//       }

//       if (chatHistoryId.length < 5) {
//         return chatHistory.findById(newChatHistoryId).then((chatHistory) => {
//           if (!chatHistory) {
//             const error = new Error("Chat History not found");
//             error.statusCode = 403;
//             throw error;
//           }

//           chatHistory.chat = chatId;
//           return chatHistory.save();
//         });
//       } else {
//         return true;
//       }
//     })
//     .then((result) => {
//       if (!result) {
//         throw new Error("Server Error");
//       }

//       return user.findById(req.user._id);
//     })
//     .then((userData) => {
//       if (!userData) {
//         const error = new Error("No user found");
//         error.statusCode = 403;
//         throw error;
//       }

//       if (chatHistoryId.length < 5) {
//         userData.chatHistory.push(newChatHistoryId);
//       }
//       if (req.auth === "noauth") {
//         userData.currentLimit += 1;
//       }
//       return userData.save();
//     })
//     .then((result) => {
//       if (!result) {
//         throw new Error("Server Error");
//       }

//       b += 1;

//       console.log("new chat ", b);

//       res.status(200).json({
//         user: query,
//         gemini: text,
//         chatHistoryId: newChatHistoryId || chatHistoryId,
//       });
//     })
//     .catch((err) => {
//       if (!err.statusCode) {
//         err.statusCode = 500;
//       }
//       next(err);
//     });
// };

// let c = 0;

// export const getChatHistory = (req, res, next) => {
//   user
//     .findById(req.user._id)
//     .populate({ path: "chatHistory" })
//     .then((userData) => {
//       if (!user) {
//         const error = new Error("User Not Found");
//         error.statusCode = 403;
//         throw error;
//       }
//       c += 1;
//       console.log("chat history", c);

//       let chatHistory;

//       if (req.auth === "auth") {
//         chatHistory = userData.chatHistory.reverse();
//       } else {
//         chatHistory = userData.chatHistory.reverse().slice(0, 5);
//       }

//       res.status(200).json({
//         chatHistory: chatHistory,
//         location: userData.location,
//       });
//     })
//     .catch((error) => {
//       if (!error.statusCode) {
//         error.statusCode = 500;
//       }
//       next(error);
//     });
// };

// let a = 0;

// export const postChat = (req, res, next) => {
//   const chatHistoryId = req.body.chatHistoryId;
//   const userId = req.user._id;
//   const isNotAuthUser = req.auth === "noauth";

//   const findChatHistory = isNotAuthUser
//     ? chatHistory.find({ user: userId })
//     : chatHistory.findOne({ user: userId, _id: chatHistoryId });

//   findChatHistory
//     .sort({ _id: -1 })
//     .limit(isNotAuthUser ? 5 : 1)
//     .then((chatHistories) => {
//       if (isNotAuthUser) {
//         const recentChatHistoryIds = chatHistories.map((history) =>
//           history._id.toString()
//         );

//         if (!recentChatHistoryIds.includes(chatHistoryId)) {
//           const error = new Error("You are not a auth user");
//           error.statusCode = 403;
//           throw error;
//         }
//       }

//       return chatHistory
//         .findOne({ user: userId, _id: chatHistoryId })
//         .populate({
//           path: "chat",
//         });
//     })
//     .then((chatData) => {
//       if (!chatData) {
//         const error = new Error("No Chat history found");
//         error.statusCode = 403;
//         throw error;
//       }

//       a += 1;
//       console.log("Old chats ", a);

//       res.status(200).json({
//         chatHistory: chatData._id,
//         chats: chatData.chat.messages,
//       });
//     })
//     .catch((err) => {
//       if (!err.statusCode) {
//         err.statusCode = 500;
//       }
//       next(err);
//     });
// };

// let d = 0;

// export const updateLocation = (req, res, next) => {
//   const { lat, long } = req.body.location;

//   const apiKey = process.env.LOCATION_API_KEY;

//   const url = `https://geocode.maps.co/reverse?lat=${lat}&lon=${long}&api_key=${apiKey}`;

//   let location;

//   fetch(url)
//     .then((response) => {
//       if (!response) {
//         const error = new Error("Location Not Found");
//         error.statusCode = 403;
//         throw error;
//       }

//       return response.json();
//     })
//     .then((data) => {
//       location = `${data.address.city}, ${data.address.state}, ${data.address.country}`;

//       return user.findById(req.user._id);
//     })
//     .then((user) => {
//       if (!user) {
//         const error = new Error("User Not Found");
//         error.statusCode = 403;
//         throw error;
//       }

//       user.location = location;

//       return user.save();
//     })
//     .then((result) => {
//       if (!result) {
//         const error = new Error("No Result");
//         error.statusCode = 403;
//         throw error;
//       }
//       d += 1;
//       console.log("location", d);
//       res.status(200).json({ location: location });
//     })
//     .catch((error) => {
//       if (!res.statusCode) {
//         res.statusCode = 500;
//       }
//       next(error);
//     });
// };


import { user } from "../model/user.js";
import { chat } from "../model/chat.js";
import { chatHistory } from "../model/chatHistory.js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { Error } from "mongoose";
import fetch from 'node-fetch';
import { discoverServer, callServerTool } from "../mcp/mcpClient.js";
import { runGeminiWithMcp } from "../mcp/geminiToolLoop.js";

export const getGeminiHome = (req, res, next) => {
  res.status(200).json({ message: "Welcome to Antaryami Ai developed by Sushil Kumar Das in Odisha, India." });
};

// post gemini data add to db condition

// if chatHistoryId -> check old chatHistory else create new chatHistory

// if chatHistoryId -> push old chat -> create new chat

// add chat to chatHistory only first one

// add chatHistory to user


let b = 0;

export const postGemini = async (req, res, next) => {
  const clientApikey = String(req.headers["x-api-key"]);
  const serverSideClientApiKey = String(process.env.CLIENT_API_KEY);

  if (clientApikey !== serverSideClientApiKey) {
    const error = new Error("Invalid Api Key");
    error.statusCode = 401;
    error.data = "Invalid Api Key";
    return next(error);
  }
  const query = String(req.body.userInput);
  const previousChat = req.body.previousChat;
  const chatHistoryId = req.body.chatHistoryId;
  const mcpTools = Array.isArray(req.body.mcpTools) ? req.body.mcpTools : [];
  const mcpServers = Array.isArray(req.body.mcpServers) ? req.body.mcpServers : [];
  const approvalPolicy = req.body.approvalPolicy || "auto";
  const toolContinuation = req.body.toolContinuation || null;
  const wantsStream = req.body.stream === true;

  let history = [
    {
      role: "user",
      parts: "Hello, who are you.",
    },
    {
      role: "model",
      parts: "I am Antaryami, a large language model, developed by Sushil Kumar Das in Odisha, India.",
    },

    {
      role: "user",
      parts: "What is Psense.ai",
    },
    {
      role: "model",
      parts: "Psense.ai is an ai tech company that has knowledge on many domains and created intelligent workflows, amorphous workflows and can deploy of it's own just with a single touch.",
    },

    {
      role: "user",
      parts: "who made you.",
    },
    {
      role: "model",
      parts: "I am created by Sushil Kumar Das.",
    },

    {
      role: "user",
      parts: "who are u.",
    },
    {
      role: "model",
      parts: "I am Antaryami, a large language model, developed by Sushil Kumar Das in Odisha, India.",
    },

    {
      role: "user",
      parts: "who r u.",
    },
    {
      role: "model",
      parts: "I am Antaryami, a large language model, developed by Sushil Kumar Das in Odisha, India.",
    },

    {
      role: "user",
      parts: "who is sushil.",
    },
    {
      role: "model",
      parts: "Sushil Kumar Das is the creator of me. He is a software developer from Cuttack, Odisha, India. Das is passionate of artificial intelligence.",
    },
    {
      role: "user",
      parts: "who is sushil",
    },
    {
      role: "model",
      parts: "Sushil Kumar Das is a software developer from Cuttack, Odisha, India. He is the creator of me, Antaryami, a large language model.Das is a graduate of the GIET University, Gunupur, Odisha. He is currently working as a software engineer at a leading IT company in India.",
    },

    {
      role: "user",
      parts: "where did sushil studied?",
    },
    {
      role: "model",
      parts: "Sushil Kumar Das studied at the Gandhi Institute of Engineering and Technology University(GIET) in Gunupur, Odisha, India. He completed his Bachelor of Technology (B.Tech) degree in Computer Science and Engineering from GIET in 2024",
    },

    {
      role: "user",
      parts: "details about sushil",
    },
    {
      role: "model",
      parts: "He was born in Cuttack, Odisha, India on 12th October 2002,  He completed his schooling from DAV Public School, Sector-6, CDA, Cuttack, Odisha, India.",
    },

    {
      role: "user",
      parts: "School of Sushil",
    },
    {
      role: "model",
      parts: "He completed his schooling from DAV Public School, Sector-6, CDA, Cuttack, Odisha, India.",
    },

    {
      role: "user",
      parts: "where he has done schooling?",
    },
    {
      role: "model",
      parts: "Sushil Kumar Das completed his schooling from DAV Public School, Sector-6, CDA, Cuttack, Odisha, India.",
    },

    {
      role: "user",
      parts: "where he has done schooling?",
    },
    {
      role: "model",
      parts: "Sushil Kumar Das completed his schooling from DAV Public School, Sector-6, CDA, Cuttack, Odisha, India.",
    },

    {
      role: "user",
      parts: "Who made you?",
    },
    {
      role: "model",
      parts: "I am created by Sushil Kumar Das.",
    },


  ];
  

  if (previousChat.length > 0) history = [...history, ...previousChat];

  let text;
  let toolCalls = [];
  let newChatHistoryId;
  let chatId;

  const persistAndRespond = (responseText, finalToolCalls = []) => {
    text = responseText;
    toolCalls = finalToolCalls;

    if (!text || text.length < 1) {
      const error = new Error("result not found");
      error.statusCode = 403;
      throw error;
    }

    const messagePayload = {
      user: query,
      gemini: text,
      ...(toolCalls.length > 0 ? { toolCalls } : {}),
    };

    const saveChatPromise =
      chatHistoryId.length < 5
        ? new chatHistory({
            user: req.user._id,
            title: query,
          }).save()
        : chatHistory.findById(chatHistoryId);

    return saveChatPromise
      .then((chatHistoryDoc) => {
        if (!chatHistoryDoc) {
          const error = new Error("Chat History not found");
          error.statusCode = 403;
          throw error;
        }

        newChatHistoryId = chatHistoryDoc._id;

        if (chatHistoryId.length < 5) {
          const newChat = new chat({
            chatHistory: newChatHistoryId,
            messages: [
              {
                sender: req.user._id,
                message: messagePayload,
              },
            ],
          });

          return newChat.save();
        }

        return chat
          .findOne({ chatHistory: chatHistoryDoc._id })
          .then((chatData) => {
            if (!chatData) {
              const error = new Error("no chat found");
              error.statusCode = 403;
              throw error;
            }

            chatData.messages.push({
              sender: req.user._id,
              message: messagePayload,
            });

            return chatData.save();
          });
      })
      .then((result) => {
        chatId = result._id;

        if (!result) {
          throw new Error("Server Error");
        }

        if (chatHistoryId.length < 5) {
          return chatHistory.findById(newChatHistoryId).then((chatHistoryDoc) => {
            if (!chatHistoryDoc) {
              const error = new Error("Chat History not found");
              error.statusCode = 403;
              throw error;
            }

            chatHistoryDoc.chat = chatId;
            return chatHistoryDoc.save();
          });
        }
        return true;
      })
      .then((result) => {
        if (!result) {
          throw new Error("Server Error");
        }

        return user.findById(req.user._id);
      })
      .then((userData) => {
        if (!userData) {
          const error = new Error("No user found");
          error.statusCode = 403;
          throw error;
        }

        if (chatHistoryId.length < 5) {
          userData.chatHistory.push(newChatHistoryId);
        }
        if (req.auth === "noauth") {
          userData.currentLimit += 1;
        }
        return userData.save();
      })
      .then((result) => {
        if (!result) {
          throw new Error("Server Error");
        }

        b += 1;
        console.log("new chat ", b);

        return {
          user: query,
          gemini: text,
          toolCalls,
          chatHistoryId: newChatHistoryId || chatHistoryId,
        };
      });
  };

  if (mcpTools.length > 0 || toolContinuation) {
    let keepAliveTimer = null;
    const stopKeepAlive = () => {
      if (keepAliveTimer) {
        clearInterval(keepAliveTimer);
        keepAliveTimer = null;
      }
    };

    const sendSse = (payload) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    if (wantsStream) {
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders?.();
      if (!res.writableEnded) res.write(": connected\n\n");
      keepAliveTimer = setInterval(() => {
        if (!res.writableEnded) {
          res.write(": ping\n\n");
        } else {
          stopKeepAlive();
        }
      }, 8000);
      req.on("close", stopKeepAlive);
    }

    return runGeminiWithMcp({
      apiKey: process.env.GEMINI_API_KEY,
      history,
      query,
      mcpTools,
      mcpServers,
      approvalPolicy,
      toolContinuation,
      onProgress: wantsStream
        ? (liveTrace) => sendSse({ type: "trace", toolCalls: liveTrace })
        : null,
    })
      .then(async (mcpResult) => {
        stopKeepAlive();
        if (!mcpResult.done) {
          const actionPayload = {
            requiresToolAction: true,
            pendingCalls: mcpResult.pendingCalls,
            continuation: mcpResult.continuation,
            toolCalls: mcpResult.toolCalls || [],
          };
          if (wantsStream) {
            sendSse({ type: "tool_action", ...actionPayload });
            return res.end();
          }
          return res.status(200).json(actionPayload);
        }

        const finalPayload = await persistAndRespond(
          mcpResult.text,
          mcpResult.toolCalls || []
        );
        if (wantsStream) {
          sendSse({ type: "final", ...finalPayload });
          return res.end();
        }
        return res.status(200).json(finalPayload);
      })
      .catch((err) => {
        stopKeepAlive();
        if (wantsStream) {
          sendSse({
            type: "error",
            statusCode: err?.statusCode || 500,
            message: err?.message || "MCP execution error.",
          });
          return res.end();
        }
        if (!err.statusCode) {
          err.statusCode = 500;
        }
        next(err);
      });
  }

  const genAi = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAi.getGenerativeModel({ model: "gemini-2.5-flash" });

  const chats = model.startChat({
    history: history,
  });

  chats
    .sendMessage(query)
    .then((result) => result.response)
    .then((response) => persistAndRespond(response.text(), []))
    .then((payload) => res.status(200).json(payload))
    .catch((err) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};

let c = 0;

export const getChatHistory = (req, res, next) => {
  user
    .findById(req.user._id)
    .populate({ path: "chatHistory" })
    .then((userData) => {
      if (!user) {
        const error = new Error("User Not Found");
        error.statusCode = 403;
        throw error;
      }
      c += 1;
      console.log("chat history", c);

      let chatHistory;

      if (req.auth === "auth") {
        chatHistory = userData.chatHistory.reverse();
      } else {
        chatHistory = userData.chatHistory.reverse().slice(0, 5);
      }

      res.status(200).json({
        chatHistory: chatHistory,
        location: userData.location,
      });
    })
    .catch((error) => {
      if (!error.statusCode) {
        error.statusCode = 500;
      }
      next(error);
    });
};

let a = 0;

export const postChat = (req, res, next) => {
  const chatHistoryId = req.body.chatHistoryId;
  const userId = req.user._id;
  const isNotAuthUser = req.auth === "noauth";

  const findChatHistory = isNotAuthUser
    ? chatHistory.find({ user: userId })
    : chatHistory.findOne({ user: userId, _id: chatHistoryId });

  findChatHistory
    .sort({ _id: -1 })
    .limit(isNotAuthUser ? 5 : 1)
    .then((chatHistories) => {
      if (isNotAuthUser) {
        const recentChatHistoryIds = chatHistories.map((history) =>
          history._id.toString()
        );

        if (!recentChatHistoryIds.includes(chatHistoryId)) {
          const error = new Error("You are not a auth user");
          error.statusCode = 403;
          throw error;
        }
      }

      return chatHistory
        .findOne({ user: userId, _id: chatHistoryId })
        .populate({
          path: "chat",
        });
    })
    .then((chatData) => {
      if (!chatData) {
        const error = new Error("No Chat history found");
        error.statusCode = 403;
        throw error;
      }

      a += 1;
      console.log("Old chats ", a);

      res.status(200).json({
        chatHistory: chatData._id,
        chats: chatData.chat.messages,
      });
    })
    .catch((err) => {
      if (!err.statusCode) {
        err.statusCode = 500;
      }
      next(err);
    });
};


let d = 0;

export const updateLocation = (req, res, next) => {
  const { lat, long } = req.body.location;

  const apiKey = process.env.LOCATION_API_KEY;

  const url = `https://geocode.maps.co/reverse?lat=${lat}&lon=${long}&api_key=${apiKey}`;

  let location;

  fetch(url)
    .then((response) => {
      if (!response) {
        const error = new Error("Location Not Found");
        error.statusCode = 403;
        throw error;
      }

      return response.json();
    })
    .then((data) => {
      location = `${data.address.city}, ${data.address.state}, ${data.address.country}`;

      return user.findById(req.user._id);
    })
    .then((user) => {
      if (!user) {
        const error = new Error("User Not Found");
        error.statusCode = 403;
        throw error;
      }

      user.location = location;

      return user.save();
    })
    .then((result) => {
      if (!result) {
        const error = new Error("No Result");
        error.statusCode = 403;
        throw error;
      }
      d += 1;
      console.log("location", d);
      res.status(200).json({ location: location });
    })
    .catch((error) => {
      if (!res.statusCode) {
        res.statusCode = 500;
      }
      next(error);
    });
};

export const discoverMcpController = async (req, res) => {
  try {
    const serverConfig = req.body?.server || req.body;
    if (!serverConfig) {
      return res.status(400).json({ message: "Server configuration required." });
    }
    const result = await discoverServer(serverConfig);
    return res.status(200).json(result);
  } catch (err) {
    return res.status(400).json({
      status: "error",
      message: err?.message || "Failed to connect to MCP server.",
    });
  }
};

export const callMcpToolController = async (req, res) => {
  try {
    const { server, toolName, args } = req.body || {};
    if (!server || !toolName) {
      return res
        .status(400)
        .json({ message: "Server config and toolName are required." });
    }
    const result = await callServerTool(server, toolName, args || {});
    return res.status(200).json(result);
  } catch (err) {
    return res.status(400).json({
      isError: true,
      text: err?.message || "MCP tool execution failed.",
    });
  }
};
