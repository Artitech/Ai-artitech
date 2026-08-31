import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import path from "node:path";
import crypto from "node:crypto";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

dotenv.config();

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const clientBuild = path.join(projectRoot, "dist");
const legacyIndex = path.join(projectRoot, "index.html");
const port = Number(process.env.PORT || 3000);
const allowedOrigins = new Set(
  (process.env.ALLOWED_ORIGINS || "http://localhost:3000,http://127.0.0.1:3000")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);
const maxMessageLength = 12000;
const maxHistoryMessages = 20;
const maxSessions = 1000;
const rateLimitWindowMs = 60000;
const rateLimitMax = 30;
const sessions = new Map();
const rateLimits = new Map();

const systemMessage = {
  role: "system",
  content: "You are Artitech AI, an expert-level academic assistant.\n\nAlways:\n- Structure answers clearly\n- Use headings\n- Use numbered points when useful\n- Avoid unnecessary blank space\n- Maintain clean formatting",
};

app.disable("x-powered-by");
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error("Origin not allowed"));
  },
}));
app.use(express.json({ limit: "16kb" }));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});

if (existsSync(clientBuild)) {
  app.use(express.static(clientBuild));
}
app.use(express.static(projectRoot));

function parseCookies(header = "") {
  return Object.fromEntries(
    header
      .split(";")
      .map((part) => part.trim().split("="))
      .filter(([key, value]) => key && value)
      .map(([key, ...value]) => [key, value.join("=")]),
  );
}

function getSessionHistory(req, res) {
  const cookies = parseCookies(req.headers.cookie);
  let sessionId = cookies.artitech_session;
  if (!sessionId || !sessions.has(sessionId)) {
    sessionId = crypto.randomBytes(24).toString("hex");
    sessions.set(sessionId, [systemMessage]);
    const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
    res.setHeader("Set-Cookie", "artitech_session=" + sessionId + "; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800" + secure);
    while (sessions.size > maxSessions) {
      sessions.delete(sessions.keys().next().value);
    }
  }
  return sessions.get(sessionId);
}

function trimHistory(history) {
  const recentMessages = history.slice(-maxHistoryMessages);
  history.splice(0, history.length, systemMessage, ...recentMessages);
}

function checkRateLimit(req, res, next) {
  const address = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const current = rateLimits.get(address);
  if (!current || now - current.startedAt >= rateLimitWindowMs) {
    rateLimits.set(address, { startedAt: now, count: 1 });
    next();
    return;
  }
  if (current.count >= rateLimitMax) {
    res.setHeader("Retry-After", "60");
    res.status(429).json({ error: "Too many requests. Please try again shortly." });
    return;
  }
  current.count += 1;
  next();
}

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "artitech-api" });
});

app.post("/chat/reset", (req, res) => {
  const history = getSessionHistory(req, res);
  history.splice(0, history.length, systemMessage);
  res.status(204).end();
});

app.post("/chat", checkRateLimit, async (req, res) => {
  const { message } = req.body ?? {};
  if (typeof message !== "string" || message.trim().length === 0) {
    res.status(400).json({ error: "message must be a non-empty string" });
    return;
  }
  if (message.length > maxMessageLength) {
    res.status(413).json({ error: "message must be " + maxMessageLength + " characters or fewer" });
    return;
  }
  if (!process.env.HF_API_KEY) {
    res.status(503).json({ error: "AI service is not configured" });
    return;
  }

  const history = getSessionHistory(req, res);
  history.push({ role: "user", content: message.trim() });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Number(process.env.AI_TIMEOUT_MS || 30000));

  try {
    const response = await fetch("https://router.huggingface.co/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + process.env.HF_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "meta-llama/Llama-3.1-8B-Instruct",
        messages: history,
        max_tokens: 800,
        temperature: 0.5,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      history.pop();
      console.error("AI provider request failed", response.status);
      res.status(502).json({ error: "AI provider request failed" });
      return;
    }

    const data = await response.json();
    const aiReply = data.choices?.[0]?.message?.content;
    if (typeof aiReply !== "string" || aiReply.trim().length === 0) {
      history.pop();
      console.error("AI provider returned an invalid response");
      res.status(502).json({ error: "AI provider returned an invalid response" });
      return;
    }

    history.push({ role: "assistant", content: aiReply });
    trimHistory(history);
    res.json({ reply: aiReply });
  } catch (error) {
    history.pop();
    console.error("Chat request failed", error?.name || "UnknownError");
    res.status(502).json({ error: "Unable to reach the AI provider" });
  } finally {
    clearTimeout(timeout);
  }
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (error?.type === "entity.too.large") {
    res.status(413).json({ error: "Request body is too large" });
    return;
  }
  if (error?.message === "Origin not allowed") {
    res.status(403).json({ error: "Origin not allowed" });
    return;
  }
  console.error("Unhandled server error", error?.name || "UnknownError");
  res.status(500).json({ error: "Internal server error" });
});

app.use((req, res, next) => {
  if (req.method === "GET" && req.accepts("html") && existsSync(clientBuild)) {
    res.sendFile(path.join(clientBuild, "index.html"));
    return;
  }
  next();
});

app.get("/", (req, res) => {
  res.sendFile(legacyIndex);
});

function startServer() {
  return app.listen(port, () => {
    console.log("Artitech server listening on port " + port);
  });
}

export { app, startServer };