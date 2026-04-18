const express = require("express");
const { PrismaClient } = require("@prisma/client");
const auth = require("../middlewares/authMiddleware");
const multer = require("multer");
const path = require("path");

const prisma = new PrismaClient();
const router = express.Router();

// ===========================
// MULTER SETUP
// ===========================
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + "-" + uniqueSuffix + ext);
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
});

// ===========================
// TEST ROUTE
// ===========================
router.get("/test", (req, res) => {
  res.send("Task routes working");
});

// ===========================
// NGO CREATES TASK
// ===========================
router.post("/", auth, async (req, res) => {
  try {
    if (req.user.role !== "NGO")
      return res.status(403).json({ message: "Only NGOs can create tasks" });

    const { title, description, category, skillsRequired, estimatedTime, deadline } = req.body;

    const task = await prisma.task.create({
      data: {
        title,
        description,
        category,
        skillsRequired: skillsRequired || [],
        estimatedTime: estimatedTime || 30,
        deadline: deadline ? new Date(deadline) : null,
        status: "POSTED",
        createdBy: req.user.id,
      },
    });

    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===========================
// GET ALL TASKS
// ===========================
router.get("/", async (req, res) => {
  try {
    const { status, category, skills } = req.query;
    const where = {};

    if (status) where.status = status;
    if (category) where.category = category;
    if (skills) where.skillsRequired = { hasSome: skills.split(",") };

    const tasks = await prisma.task.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===========================
// GET MY TASKS
// ===========================
router.get("/my/all", auth, async (req, res) => {
  try {
    const isNGO = req.user.role === "NGO";
    const where = isNGO ? { createdBy: req.user.id } : { assignedTo: req.user.id };

    const tasks = await prisma.task.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        assignee: {
          select: { name: true },
        },
      },
    });

    const formattedTasks = tasks.map((t) => ({
      ...t,
      volunteerName: t.assignee ? t.assignee.name : "Not Assigned",
    }));

    res.json(formattedTasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===========================
// VOLUNTEER ACCEPTS TASK
// ===========================
router.put("/:id/accept", auth, async (req, res) => {
  try {
    if (req.user.role !== "VOLUNTEER")
      return res.status(403).json({ message: "Only volunteers can accept tasks" });

    const taskId = parseInt(req.params.id, 10);
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });

    const today = new Date().toDateString();
    const lastAccepted = user.lastAcceptedDate
      ? new Date(user.lastAcceptedDate).toDateString()
      : null;

    if (lastAccepted === today && user.tasksAcceptedToday >= 5) {
      return res.status(429).json({ message: "Daily task limit reached (5 tasks/day)" });
    }

    const task = await prisma.task.findUnique({ where: { id: taskId } });
    if (!task || task.status !== "POSTED")
      return res.status(400).json({ message: "Task not available" });

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: { status: "ACCEPTED", assignedTo: req.user.id, acceptedAt: new Date() },
    });

    await prisma.user.update({
      where: { id: req.user.id },
      data: {
        tasksAcceptedToday: lastAccepted === today ? user.tasksAcceptedToday + 1 : 1,
        lastAcceptedDate: new Date(),
      },
    });

    res.json(updatedTask);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===========================
// VOLUNTEER STARTS TASK
// ===========================
router.put("/:id/start", auth, async (req, res) => {
  try {
    const taskId = parseInt(req.params.id, 10);
    const task = await prisma.task.findUnique({ where: { id: taskId } });

    if (!task) return res.status(404).json({ message: "Task not found" });

    if (
      req.user.role !== "VOLUNTEER" ||
      task.assignedTo !== req.user.id ||
      task.status !== "ACCEPTED"
    ) {
      return res.status(403).json({ message: "Not allowed" });
    }

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: { status: "IN_PROGRESS", acceptedAt: task.acceptedAt || new Date() },
    });

    res.json(updatedTask);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===========================
// VOLUNTEER SUBMITS TASK
// ===========================
router.put("/:id/submit", auth, upload.single("file"), async (req, res) => {
  try {
    const taskId = parseInt(req.params.id, 10);
    const task = await prisma.task.findUnique({ where: { id: taskId } });

    if (!task) return res.status(404).json({ message: "Task not found" });

    if (
      req.user.role !== "VOLUNTEER" ||
      task.assignedTo !== req.user.id ||
      task.status !== "IN_PROGRESS"
    ) {
      return res.status(403).json({ message: "Not allowed" });
    }

    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: {
        status: "SUBMITTED",
        submittedAt: new Date(),
        submissionFile: req.file.path.replace(/\\/g, "/"),
      },
    });

    res.json(updatedTask);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===========================
// NGO REVIEWS TASK
// ===========================
router.put("/:id/review", auth, async (req, res) => {
  try {
    const { action, feedback } = req.body;
    const taskId = parseInt(req.params.id, 10);

    const task = await prisma.task.findUnique({ where: { id: taskId } });

    if (!task) return res.status(404).json({ message: "Task not found" });

    if (req.user.role !== "NGO" || task.createdBy !== req.user.id || task.status !== "SUBMITTED") {
      return res.status(403).json({ message: "Not allowed" });
    }

    if (!["COMPLETED", "REJECTED"].includes(action)) {
      return res.status(400).json({ message: "Invalid action" });
    }

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: {
        status: action,
        completedAt: action === "COMPLETED" ? new Date() : null,
        feedback,
      },
    });

    // ===========================
    // BADGE LOGIC
    // ===========================
    if (action === "COMPLETED" && task.assignedTo) {
      const volunteer = await prisma.user.findUnique({
        where: { id: task.assignedTo },
      });

      const completedTasks = await prisma.task.findMany({
        where: { assignedTo: task.assignedTo, status: "COMPLETED" },
      });

      const newBadges = [...(volunteer.badges || [])];

      const categoryCounts = {};
      completedTasks.forEach((t) => {
        categoryCounts[t.category] = (categoryCounts[t.category] || 0) + 1;
      });

      const badgeRules = [
        { count: 1, category: "Translation", badge: "🌐 Translator" },
        { count: 3, category: "Translation", badge: "🌐 Expert Translator" },
        { count: 1, category: "Writing", badge: "✍️ Writer" },
        { count: 3, category: "Writing", badge: "✍️ Expert Writer" },
        { count: 1, category: "Design", badge: "🎨 Designer" },
        { count: 3, category: "Design", badge: "🎨 Expert Designer" },
        { count: 1, category: "Research", badge: "🔍 Researcher" },
        { count: 1, category: "Data Entry", badge: "📊 Data Analyst" },
        { count: 5, category: null, badge: "⭐ Rising Star" },
        { count: 10, category: null, badge: "🏆 Top Volunteer" },
      ];

      badgeRules.forEach((rule) => {
        const count = rule.category
          ? categoryCounts[rule.category] || 0
          : completedTasks.length;

        if (count >= rule.count && !newBadges.includes(rule.badge)) {
          newBadges.push(rule.badge);
        }
      });

      await prisma.user.update({
        where: { id: task.assignedTo },
        data: { badges: newBadges },
      });
    }

    res.json(updatedTask);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===========================
// ANALYTICS
// ===========================
router.get("/analytics/stats", async (req, res) => {
  try {
    const totalCompleted = await prisma.task.count({ where: { status: "COMPLETED" } });
    const activeVolunteers = await prisma.user.count({ where: { role: "VOLUNTEER" } });

    const completedTasks = await prisma.task.findMany({
      where: {
        status: "COMPLETED",
        acceptedAt: { not: null },
        completedAt: { not: null },
      },
    });

    let avgTime = 0;

    if (completedTasks.length > 0) {
      const totalTime = completedTasks.reduce((sum, task) => {
        const diff = new Date(task.completedAt) - new Date(task.acceptedAt);
        return sum + diff;
      }, 0);

      avgTime = Math.round(totalTime / completedTasks.length / (1000 * 60));
    }

    res.json({
      totalTasksCompleted: totalCompleted,
      activeVolunteers,
      avgCompletionTime: avgTime,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;