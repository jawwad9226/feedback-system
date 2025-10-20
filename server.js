const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");
const bcrypt = require("bcrypt");
const path = require("path");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from public directory
app.use(express.static(path.join(__dirname, "public")));

// Database connection
const DB_CONFIG = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  connectionLimit: 10,
};

let pool;
async function initDb() {
  pool = mysql.createPool(DB_CONFIG);
  try {
    const [rows] = await pool.query("SELECT 1+1 AS ok");
    console.log("✓ MySQL pool created");
  } catch (err) {
    console.error("✗ MySQL connection error:", err.message);
    process.exit(1);
  }
}
initDb();

// Helper functions
async function hashPassword(plain) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(plain, salt);
}

async function comparePassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Server is running" });
});

// Login endpoint
app.post("/api/login", async (req, res) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password || !role) {
      return res.status(400).json({ success: false, message: "Missing credentials" });
    }

    const table = role === "student" ? "students" : 
                 role === "faculty" ? "faculty" : "admins";
    
    const [users] = await pool.query(`SELECT * FROM \`${table}\` WHERE email = ?`, [email]);
    
    if (users.length === 0) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const user = users[0];
    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    // Don't send password hash back
    delete user.password;
    res.json({ success: true, user: { ...user, role } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// Get all subjects
app.get("/api/subjects", async (req, res) => {
  try {
    const [subjects] = await pool.query("SELECT * FROM subjects ORDER BY name");
    res.json(subjects);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Error fetching subjects" });
  }
});

// Submit feedback
app.post("/api/feedback", async (req, res) => {
  try {
    const { student_id, subject_id, rating, suggestion } = req.body;
    if (!student_id || !subject_id || !rating) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }

    await pool.query(
      "INSERT INTO feedback (student_id, subject_id, rating, suggestion) VALUES (?, ?, ?, ?)",
      [student_id, subject_id, rating, suggestion || null]
    );
    
    res.json({ success: true, message: "Feedback submitted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Error submitting feedback" });
  }
});

// Get all feedback
app.get("/api/feedback", async (req, res) => {
  try {
    const [feedback] = await pool.query(`
      SELECT f.*, s.name as student_name, sub.name as subject_name 
      FROM feedback f
      JOIN students s ON f.student_id = s.id
      JOIN subjects sub ON f.subject_id = sub.id
      ORDER BY f.created_at DESC
    `);
    res.json(feedback);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Error fetching feedback" });
  }
});

// Create public directory and index.html if they don't exist
const publicDir = path.join(__dirname, "public");
const fs = require("fs");
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir);
  fs.writeFileSync(
    path.join(publicDir, "index.html"),
    `<h1>Feedback System API</h1><p>Backend is running. Use the API endpoints to interact with the system.</p>`
  );
}

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
