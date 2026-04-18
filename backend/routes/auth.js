const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");
const auth = require("../middlewares/authMiddleware");
const passport = require("passport");

const prisma = new PrismaClient();
const router = express.Router();

// REGISTER
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role, skills } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: "All fields required" });
    }

    const userExists = await prisma.user.findUnique({
      where: { email },
    });

    if (userExists) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role,
        skills: skills || [],
        badges: [],
      },
    });

    res.status(201).json({
      message: "User registered successfully",
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Prevent login if Google user has no password
    if (user.password === "GOOGLE_AUTH") {
      return res.status(400).json({
        message: "This account uses Google login. Please continue with Google.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET USER PROFILE
router.get("/profile", auth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        skills: true,
        badges: true,
      },
    });

    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// UPDATE USER PROFILE
router.put("/profile", auth, async (req, res) => {
  try {
    const { name, skills } = req.body;

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { name, skills },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        skills: true,
        badges: true,
      },
    });

    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ==============================
// GOOGLE OAuth - start
// ==============================
router.get("/google", passport.authenticate("google", {
  scope: ["profile", "email"],
}));


// ==============================
// GOOGLE OAuth - callback
// ==============================
router.get(
  "/google/callback",
  passport.authenticate("google", { failureRedirect: "/login.html" }),
  async (req, res) => {
    try {
      const user = req.user;

      // If role not selected yet → send to choose-role page
      if (!user.role || user.role === "PENDING") {
        return res.redirect(
          `http://127.0.0.1:5500/frontend/choose-role.html?id=${user.id}&name=${encodeURIComponent(user.name)}`
        );
      }

      // If role exists → create token and send to login page
      const token = jwt.sign(
        { id: user.id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
      );

      return res.redirect(
        `http://127.0.0.1:5500/frontend/login.html?token=${token}&role=${user.role}&name=${encodeURIComponent(user.name)}`
      );

    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }
);


// ==============================
// SET ROLE AFTER GOOGLE LOGIN
// ==============================
router.post("/set-role", async (req, res) => {
  try {
    const { userId, role } = req.body;

    if (!userId || !role) {
      return res.status(400).json({ message: "UserId and role required" });
    }

    if (role !== "VOLUNTEER" && role !== "NGO") {
      return res.status(400).json({ message: "Invalid role selected" });
    }

    const user = await prisma.user.update({
      where: { id: Number(userId) },
      data: { role },
    });

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Role set successfully",
      token,
      role: user.role,
      name: user.name,
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /auth/set-role
router.post("/set-role", async (req, res) => {
  try {
    const { userId, role } = req.body;

    // Validate input
    if (!userId || !role) {
      return res.status(400).json({ message: "Missing userId or role" });
    }

    const validRoles = ["VOLUNTEER", "NGO"];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    // Update user role
    const updatedUser = await prisma.user.update({
      where: { id: parseInt(userId, 10) },
      data: { role }
    });

    // Issue JWT
    const token = jwt.sign(
      { id: updatedUser.id, role: updatedUser.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      token,
      role: updatedUser.role,
      name: updatedUser.name
    });

  } catch (err) {
    console.error("Error setting role:", err);
    res.status(500).json({ error: "Could not set role" });
  }
});


module.exports = router;