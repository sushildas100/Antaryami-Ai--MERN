import express from "express";
import mongoose from "mongoose";
import requestIp from "request-ip";
import "dotenv/config";
import cros from "cors";

const MONGODB_URL = `mongodb+srv://kuddul0:7TY5Zs00ISBkJuuS@antaryami.cppb25o.mongodb.net/?retryWrites=true&w=majority&appName=Antaryami`;
const PORT_NO = 3030;

const app = express();
app.set("trust proxy", 1);

function normalizeOrigin(raw = "") {
  return String(raw || "").trim().replace(/\/+$/, "");
}

const configuredOrigins = new Set(
  [
    process.env.CLIENT_REDIRECT_URL,
    process.env.CORS_ALLOWED_ORIGINS,
    "https://antaryami-ai.netlify.app",
    "https://www.antaryami-ai.netlify.app",
  ]
    .filter(Boolean)
    .flatMap((v) => String(v).split(","))
    .map(normalizeOrigin)
    .filter(Boolean)
);

function isOriginAllowed(origin) {
  if (!origin) return true;
  const clean = normalizeOrigin(origin);
  if (configuredOrigins.has(clean)) return true;
  if (/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(clean)) {
    return true;
  }
  if (/^https:\/\/([a-z0-9-]+--)?antaryami-ai\.netlify\.app$/i.test(clean)) {
    return true;
  }
  return false;
}

const corsOptions = {
  origin(origin, callback) {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Api-Key", "Accept"],
  exposedHeaders: ["Content-Type", "Mcp-Session-Id"],
  maxAge: 86400,
  optionsSuccessStatus: 200,
  credentials: true,
};

// Apply CORS and preflight handling BEFORE body parsing so errors (413/400/500) still include CORS headers
app.use(cros(corsOptions));
app.options("*", cros(corsOptions));

app.use(express.json({ limit: "10mb" }));
app.use(requestIp.mw());

import publicRoutes from "./router/public.js";
import authRoutes from "./router/auth.js";

app.use("/gemini", publicRoutes);
app.use(authRoutes);

app.use((error, req, res, next) => {
  console.log(error);
  if (res.headersSent) {
    return next(error);
  }
  const reqOrigin = req.headers.origin;
  if (reqOrigin && isOriginAllowed(reqOrigin) && !res.getHeader("Access-Control-Allow-Origin")) {
    res.setHeader("Access-Control-Allow-Origin", normalizeOrigin(reqOrigin));
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Vary", "Origin");
  }
  const status = error.statusCode || 500;
  const message = error.message;
  const data = error.data;

  res.status(status).json({ message: message, data: data, error: error });
});

mongoose
  .connect(MONGODB_URL)
  .then((result) => {
    app.listen(process.env.PORT || PORT_NO, () => {
      console.log(`Antaryami server is running on port ${PORT_NO}`);
    });
  })
  .catch((err) => {
    console.log(err);
  });
