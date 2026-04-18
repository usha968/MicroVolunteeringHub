const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const express = require("express");
const { PrismaClient } = require("@prisma/client");
const auth = require("../middlewares/authMiddleware");
const isAdmin = require("../middlewares/adminMiddleware");

const prisma = new PrismaClient();
const router = express.Router();


router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const admin = await prisma.user.findFirst({
      where: { email, role: "ADMIN" }
    });

    if (!admin) {
      return res.status(401).json({ message: "Admin not found" });
    }

    const isMatch = await bcrypt.compare(password, admin.password);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid password" });
    }

    const token = jwt.sign(
      { id: admin.id, role: admin.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      token,
      user: {
        id: admin.id,
        name: admin.name,
        role: admin.role
      }
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


/* ===========================
   ADMIN STATS
=========================== */
router.get("/stats", auth, isAdmin, async (req, res) => {
  try {
    const totalUsers = await prisma.user.count();
    const totalNGOs = await prisma.user.count({ where: { role: "NGO" } });
    const totalVolunteers = await prisma.user.count({ where: { role: "VOLUNTEER" } });
    const totalTasks = await prisma.task.count();

    res.json({ totalUsers, totalNGOs, totalVolunteers, totalTasks });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ===========================
   GET ALL USERS
=========================== */
router.get("/users", auth, isAdmin, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, createdAt: true }
    });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ===========================
   GET ALL TASKS
=========================== */
router.get("/tasks", auth, isAdmin, async (req, res) => {
  try {
    const tasks = await prisma.task.findMany({
      include: {
        creator: { select: { name: true } },
        assignee: { select: { name: true } }
      },
      orderBy: { createdAt: "desc" }
    });

    const formatted = tasks.map(t => ({
      ...t,
      ngoName: t.creator?.name || "—",
      volunteerName: t.assignee?.name || "—"
    }));

    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ===========================
   GET NGOS ONLY
=========================== */
router.get("/ngos", auth, isAdmin, async (req, res) => {
  try {
    const ngos = await prisma.user.findMany({
      where: { role: "NGO" },
      select: { id: true, name: true, email: true, createdAt: true }
    });
    res.json(ngos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/debug/users", async (req, res) => {
  try {
    const users = await prisma.user.findMany();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE user by admin
router.delete("/delete/:id", async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    if (!req.headers.authorization) return res.status(401).json({ message: "No token" });
    const token = req.headers.authorization.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== "ADMIN") return res.status(403).json({ message: "Not admin" });

    const deleted = await prisma.user.delete({ where: { id: userId } });
    res.json({ message: `Deleted ${deleted.name}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// ... your existing imports and setup ...

/* ===========================
   GET VOLUNTEERS ONLY
=========================== */
router.get("/volunteers", auth, isAdmin, async (req, res) => {
  try {
    const volunteers = await prisma.user.findMany({
      where: { role: "VOLUNTEER" },
      select: { id: true, name: true, email: true, role: true, createdAt: true }
    });
    res.json(volunteers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ===========================
   GET TASKS FOR USER BY ID
=========================== */
router.get("/users/:id/tasks", auth, isAdmin, async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ message: "User not found" });

    let createdTasks = [];
    let completedTasks = [];

    if (user.role === "NGO") {
      // Find tasks where this user is the creator
      createdTasks = await prisma.task.findMany({
        where: { createdBy: userId }, 
        orderBy: { createdAt: "desc" }
      });
    } else if (user.role === "VOLUNTEER") {
      // Find tasks where this user is the assignee
      completedTasks = await prisma.task.findMany({
        where: { assignedTo: userId },
        orderBy: { createdAt: "desc" }
      });
    }

    res.json({ 
      createdTasks: createdTasks || [], 
      completedTasks: completedTasks || [] 
    });
  } catch (err) {
    console.error("Detailed Backend Error:", err);
    res.status(500).json({ error: err.message, createdTasks: [], completedTasks: [] });
  }
});

module.exports = router;


