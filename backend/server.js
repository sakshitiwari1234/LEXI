require("dotenv").config();

const mongoose = require("mongoose");
const express = require("express");
const cors = require("cors");
const path = require("path");

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const Note = require("./models/Note");
const User = require("./models/User");
const auth = require("./middleware/auth");

const app = express();

app.use(cors());
app.use(express.json());
// app.use(express.static(path.join(__dirname, "../frontend")));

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

app.get("/", async (req, res) => {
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

    if (!email || !password) return res.status(400).json({ message: "Email and password required" });
    if (password.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters" });

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) return res.status(409).json({ message: "Email already registered" });

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name || "",
      email: email.toLowerCase().trim(),
      passwordHash
    });

    const token = signToken(user);
    res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    console.error("Signup error: " , err);
    res.status(500).json({ message: "Signup failed" });
  }
  
});

// app.post("/auth/login", async (req, res) => {
//   try {
//     const { email, password } = req.body;

//     if (!email || !password) return res.status(400).json({ message: "Email and password required" });

//     const user = await User.findOne({ email: email.toLowerCase().trim() });
//     if (!user) return res.status(401).json({ message: "Invalid credentials" });

//     const ok = await bcrypt.compare(password, user.passwordHash);
//     if (!ok) return res.status(401).json({ message: "Invalid credentials" });

//     const token = signToken(user);
//     res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
//   } catch (err) {
//     console.error("Login error:", err)
//     res.status(500).json({ message: "Login failed" });
//   }
// });

app.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password required" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) return res.status(401).json({ message: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ message: "Invalid credentials" });

    const token = signToken(user); // ✅ use the same helper everywhere

    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email }
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Login failed" });
  }
});


// ------------- PROTECTED NOTES -------------
app.get("/notes", auth, async (req, res) => {
  const notes = await Note.find({ userId: req.user.id }).sort({ createdAt: -1 });
  res.json(notes);
});

app.post("/summarize", auth, async (req, res) => {
  const { title, text } = req.body;
  

  if (!text || text.trim().length === 0) {
    return res.status(400).json({ message: "Text is required" });
  }

  const sentences = text
    .split(".")
    .map((s) => s.trim())
    .filter(Boolean);

  const summary =
    sentences.slice(0, 2).join(". ") +
    (sentences.length > 2 ? "..." : ".");

  const newNote = new Note({
    userId: req.user.id,
    title: title || "Untitled",
    originalText: text,
    summary
  });

  await newNote.save();
  res.json(newNote);
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
