
const express = require("express");
const cors = require("cors");
const path = require("path");

require("dotenv").config();
require("./config/db");

const app = express();

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173"
}));

app.use(express.json());

// Serve uploaded learning materials
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

// API Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/admin", require("./routes/admin"));
app.use("/api/instructor", require("./routes/instructor"));
app.use("/api/student", require("./routes/student"));

// Health Check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Grade Up backend is running!"
  });
});

// Handle unknown API routes
app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found"
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Backend Error:", err.message);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error"
  });
});

// Start Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Grade Up backend running on port ${PORT}`);
});
