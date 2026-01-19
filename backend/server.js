require("dotenv").config();

const mongoose = require("mongoose");
const express = require("express");
const cors = require("cors");
const path = require("path");

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const multer = require("multer");
const pdfParsePkg = require("pdf-parse");

const Note = require("./models/Note");
const User = require("./models/User");
const auth = require("./middleware/auth");

const app = express();
// hi const app will start 

app.use(cors());
app.use(express.json());

// ---- Safety checks
if (!process.env.JWT_SECRET) {
  console.error("❌ Missing JWT_SECRET in .env");
  process.exit(1);
}
if (!process.env.MONGO_URI) {
  console.error("❌ Missing MONGO_URI in .env");
  process.exit(1);
}

// ---- DB connect
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected to Node.js ✅"))
  .catch((err) => console.error("MongoDB connection error ❌", err));

// ---- Serve frontend
app.use(express.static(path.join(__dirname, "../frontend")));

// ---- Multer setup (file uploads)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

// ✅ pdf-parse export normalize (IMPORTANT)
const pdfParseFn =
  typeof pdfParsePkg === "function"
    ? pdfParsePkg
    : (pdfParsePkg?.default || pdfParsePkg?.pdfParse || pdfParsePkg?.parse);

console.log("pdf-parse keys:", Object.keys(pdfParsePkg || {}));
console.log("pdfParseFn typeof:", typeof pdfParseFn);

if (typeof pdfParseFn !== "function") {
  console.error("❌ pdf-parse did not export a function. Fix pdf-parse version / export.");
  process.exit(1);
}

// ---- Landing
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/index.html"));
});

// ---- helper
function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
}

// ---------------- AUTH ----------------
app.post("/auth/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: "Email and password required" });
    if (password.length < 6)
      return res.status(400).json({ message: "Password must be at least 6 characters" });

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) return res.status(409).json({ message: "Email already registered" });

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name || "",
      email: email.toLowerCase().trim(),
      passwordHash,
    });

    const token = signToken(user);
    res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ message: "Signup failed" });
  }
});

app.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: "Email and password required" });

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) return res.status(401).json({ message: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ message: "Invalid credentials" });

    const token = signToken(user);

    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Login failed" });
  }
});

// ------------- TEXT SUMMARIZE -------------
app.post("/summarize", auth, async (req, res) => {
  try {
    const { title, text } = req.body;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({ message: "Text is required" });
    }

    const sentences = text
      .split(".")
      .map((s) => s.trim())
      .filter(Boolean);

    const summary =
      sentences.slice(0, 2).join(". ") + (sentences.length > 2 ? "..." : ".");

    const newNote = new Note({
      userId: req.user.id,
      title: title || "Untitled",
      originalText: text,
      summary,
      sourceType: "text",
      sourceMeta: {},
    });

    await newNote.save();
    res.json(newNote);
  } catch (err) {
    console.error("Text summarize error:", err);
    res.status(500).json({ message: "Summarization failed" });
  }
});

// ------------- PDF SUMMARIZE -------------
app.post("/pdf/summarize", auth, upload.single("file"), async (req, res) => {
  try {
    console.log("---- /pdf/summarize HIT ----");
    console.log("file:", req.file?.originalname, req.file?.mimetype, req.file?.size);

    if (!req.file) {
      return res.status(400).json({ message: "PDF file is required" });
    }

    const mt = req.file.mimetype || "";
    if (!mt.includes("pdf")) {
      return res.status(400).json({ message: "Only PDF files are supported" });
    }

    // ✅ extract text
    const parsed = await pdfParseFn(req.file.buffer);
    const text = (parsed?.text || "").trim();

    console.log("extracted text length:", text.length);

    if (!text) {
      return res.status(400).json({
        message: "No text found in PDF (scanned PDFs not supported yet)",
      });
    }

    // same summary logic
    const sentences = text
      .split(".")
      .map((s) => s.trim())
      .filter(Boolean);

    const summary =
      sentences.slice(0, 2).join(". ") + (sentences.length > 2 ? "..." : ".");

    const newNote = new Note({
      userId: req.user.id,
      title: req.body.title || req.file.originalname || "PDF Note",
      originalText: text,
      summary,
      sourceType: "pdf",
      sourceMeta: {
        filename: req.file.originalname,
        size: req.file.size,
      },
    });

    await newNote.save();
    return res.json(newNote);
  } catch (err) {
    console.error("PDF summarize error FULL:", err);
    return res.status(500).json({ message: err.message || "PDF summarization failed" });
  }
});

// ------------- NOTES -------------
app.get("/notes", auth, async (req, res) => {
  const notes = await Note.find({ userId: req.user.id }).sort({ createdAt: -1 });
  res.json(notes);
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
