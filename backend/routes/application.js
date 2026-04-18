const express = require("express");
const router = express.Router();
const prisma = require("../prisma/client");
const authMiddleware = require("../middlewares/authMiddleware");

// -------------------------
// Apply to a task (Volunteer)
// -------------------------
router.post("/apply/:taskId", authMiddleware, async (req, res) => {
  try {
    const taskId = parseInt(req.params.taskId, 10); // ✅ convert to Int
    const userId = req.user.id;

    // Prevent duplicate application
    const existing = await prisma.application.findFirst({
      where: {
        taskId,
        volunteerId: userId
      }
    });

    if (existing) {
      return res.status(400).json({ message: "Already applied" });
    }

    const application = await prisma.application.create({
      data: {
        taskId,
        volunteerId: userId
      }
    });

    res.json(application);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------
// Get all applicants for a task (NGO)
// -------------------------
router.get("/task/:taskId", authMiddleware, async (req, res) => {
  try {
    const taskId = parseInt(req.params.taskId, 10); // ✅ convert to Int

    const applications = await prisma.application.findMany({
      where: { taskId },
      include: {
        volunteer: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    res.json(applications);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------
// Update application status (NGO)
// -------------------------
router.patch("/:id/status", authMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10); // ✅ convert to Int
    const { status } = req.body; // ACCEPTED / REJECTED

    const updated = await prisma.application.update({
      where: { id },
      data: { status }
    });

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

console.log("Application route hit"); // optional debug log

// -------------------------
// Export router (at bottom!)
// -------------------------
module.exports = router;