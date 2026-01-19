const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const mongoSanitize = require("express-mongo-sanitize");
const cookieParser = require("cookie-parser");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

// ---------------- SECURITY MIDDLEWARE ----------------

app.use(helmet());
app.use(cookieParser());

// Rate limiter (dev-friendly)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    msg: "Too many requests from this IP, please try again after 15 minutes.",
  },
});

app.use("/api/", limiter);
app.use(mongoSanitize());

// CORS configuration
app.use(
  cors({
    origin: "http://localhost:4200",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "x-auth-token", "Authorization"],
    credentials: true,
  })
);

// Parse JSON bodies
app.use(express.json({ limit: "10kb" }));

// ----------------------------------------------------
// 🔒 IMPORTANT FIX: Remove newline (%0A) from URL
// This fixes: Cannot POST /api/upload%0A
// ----------------------------------------------------
app.use((req, res, next) => {
  if (req.url.includes("%0A")) {
    req.url = req.url.replace(/%0A/g, "");
  }
  next();
});

// ---------------- DEBUG LOGGING ----------------
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ---------------- DATABASE ----------------
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB Connected");
  })
  .catch((err) => {
    console.error("❌ DB Error:", err.message);
  });



// ---------------- ROUTES ----------------
app.use("/api/auth", require("./routes/auth"));
app.use("/api/menu", require("./routes/menu"));
app.use("/api/orders", require("./routes/orders"));
app.use("/api/upload", require("./routes/upload"));

// Health check
app.get("/", (req, res) => {
  res.send("Killa Restaurant API Running 🚀");
});

// ---------------- SERVER START ----------------
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

