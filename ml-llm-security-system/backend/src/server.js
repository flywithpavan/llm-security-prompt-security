require("dotenv").config();

const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const mongoose = require("mongoose");

const connectDB = require("./config/db");
const { requireAuth } = require("./middleware/auth");
const { fixedWindowLimiter, banGuard } = require("./middleware/rateLimiter");
const rateLimit = require("express-rate-limit");
const { checkHealth } = require("./services/mlService");

const authRoutes = require("./routes/auth");
const checkPromptRoutes = require("./routes/checkPrompt");
const checkMultimodalRoutes = require("./routes/checkMultimodal");
const dashboardRoutes = require("./routes/dashboard");
const chatRoutes = require("./routes/chats");

// Unhandled process errors exit so the container supervisor can restart safely.
process.on("unhandledRejection", (reason) => {
  console.error("[server] Unhandled promise rejection; exiting for supervisor restart");
  process.exit(1);
});
process.on("uncaughtException", (err) => {
  console.error("[server] Uncaught exception; exiting for supervisor restart");
  process.exit(1);
});

const app = express();
const PORT = process.env.PORT || 5000;

app.disable("x-powered-by");
app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS || 0));
const origins = new Set((process.env.CORS_ORIGINS || "http://localhost:5173").split(",").map(x => x.trim()).filter(Boolean));
app.use(cors({ origin(origin, cb) { cb(null, !origin || origins.has(origin)); } }));
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  res.set("X-Content-Type-Options", "nosniff");
  next();
});
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));


connectDB();

app.get("/api/health", async (req, res) => {
  const mlHealth = await checkHealth();
  const mongoStates = ["disconnected", "connected", "connecting", "disconnecting"];
  const mongoState = mongoStates[mongoose.connection.readyState] || "unknown";
  const allOk = mlHealth.status === "ok" && mongoState === "connected";
  res.status(allOk ? 200 : 503).json({
    status: allOk ? "ok" : "degraded",
    ml_service: mlHealth,
    mongodb: { state: mongoState },
  });
});

app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false }), authRoutes);
app.use("/api/chats", chatRoutes);
app.use("/api/check-prompt", requireAuth, banGuard, fixedWindowLimiter, checkPromptRoutes);
app.use("/api/check-multimodal", requireAuth, banGuard, fixedWindowLimiter, checkMultimodalRoutes);
app.use("/api/dashboard", requireAuth, dashboardRoutes);

app.use((req, res) => res.status(404).json({ error: "Not found" }));

app.use((err, req, res, next) => {
  console.error("[server] Request failed:", err.name);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`[server] LLM Security backend listening on port ${PORT}`);
});
