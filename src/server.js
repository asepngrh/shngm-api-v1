const express = require("express");
const cors = require("cors");
const path = require("path");
const rateLimiter = require("./middleware/rateLimiter");
const router = require("./router");

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(rateLimiter(100, 60 * 1000)); // 100 req/menit per IP

// Serve halaman UI dokumentasi publik
app.use(express.static(path.join(__dirname, "../public")));

// Log setiap request
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const ms = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} → ${res.statusCode} (${ms}ms)`);
  });
  next();
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use("/api", router);

// Root → redirect ke UI docs
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../public/index.html"));
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🍥 Shinigami Comic API`);
  console.log(`🚀 Server berjalan di http://localhost:${PORT}`);
  console.log(`📖 UI Docs    : http://localhost:${PORT}/`);
  console.log(`⚡ API Base   : http://localhost:${PORT}/api\n`);
});

module.exports = app;
