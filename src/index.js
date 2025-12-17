import express from "express";
import dotenv from "dotenv";
import process from "process";
import morgan from "morgan";
import os from "os";
import helmet from "helmet";
import cors from "cors";
import { createClient } from "redis";

// Load Environment Variables
dotenv.config({ quiet: true });

const app = express();
const PORT = process.env.PORT || 42333;
const SHUTDOWN_TIMEOUT = 10000; // 10 seconds

// Redis client setup
const REDIS_HOST = process.env.REDIS_HOST || "localhost";
const REDIS_PORT = process.env.REDIS_PORT || 6379;

const redisClient = createClient({
  socket: {
    host: REDIS_HOST,
    port: REDIS_PORT,
  },
});

// Redis connection error handling
redisClient.on("error", (err) => {
  console.error("Redis Client Error:", err);
});

redisClient.on("connect", () => {
  console.log("Redis Client Connected");
});

// Connect to Redis
redisClient.connect().catch((err) => {
  console.error("Failed to connect to Redis:", err);
});

// Security headers
app.use(helmet());

// logs HTTP requests to the console
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

// Parse JSON bodies
app.use(express.json());

// Allow CORS from the Vite dev server (adjust via VITE_ORIGIN env var if needed)
const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:5173'];
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

app.get("/", (req, res) => {
  const memoryUsage = process.memoryUsage();

  const response = {
    message: "Service is operational",
    status: "up",
    timestamp: new Date().toISOString(),
    system: {
      hostname: os.hostname(),
      platform: os.platform(),
      uptime: process.uptime(),
      memory: {
        rss: `${Math.round(memoryUsage.rss / 1024 / 1024)} MB`,
        heapTotal: `${Math.round(memoryUsage.heapTotal / 1024 / 1024)} MB`,
      },
    },
  };
  res.json(response);
});

// Simple health check for monitoring tools
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

// Readiness check for container orchestration
app.get("/ready", (req, res) => {
  res.status(200).json({ status: "ready" });
});

// Visit counter endpoint using Redis
app.get("/visits", async (req, res) => {
  try {
    if (!redisClient.isOpen) {
      await redisClient.connect();
    }

    // Increment visit count
    const visits = await redisClient.incr("site:visits");

    res.json({
      visits: visits,
      message: "Visit count retrieved successfully",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Redis error in /visits:", err);
    res.status(503).json({
      error: "Service temporarily unavailable",
      message: "Unable to connect to Redis",
    });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Express error:", err.stack);
  res.status(500).json({ error: "Internal server error" });
});

// Start the server
const server = app.listen(PORT, () => {
  console.log(
    `Server running on http://localhost:${PORT} | PID: ${process.pid}`,
  );
});

// Handle server binding errors
server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use`);
    process.exit(1);
  }
  throw err;
});

const shutdown = (signal) => {
  console.log(`\n${signal} signal received: closing HTTP server`);

  const timeout = setTimeout(() => {
    console.error("Forced shutdown after timeout");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT);

  server.close(async () => {
    clearTimeout(timeout);
    console.log("HTTP server closed");

    // Close Redis connection
    if (redisClient.isOpen) {
      await redisClient.quit();
      console.log("Redis connection closed");
    }

    process.exit(0);
  });
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
  process.exit(1);
});
