const express = require("express");
const { PrismaClient } = require("@prisma/client");
const auth = require("../middlewares/authMiddleware");

const prisma = new PrismaClient();
const router = express.Router();

/* ===========================
   GET ALL VOLUNTEERS
=========================== */
router.get("/volunteers", async (req, res) => {
  try {
    const volunteers = await prisma.user.findMany({
      where: { role: "VOLUNTEER" },
      select: { id: true, name: true, email: true, skills: true },
    });
    res.json(volunteers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ===========================
   GET ALL NGOS
=========================== */
router.get("/ngos", async (req, res) => {
  try {
    const ngos = await prisma.user.findMany({
      where: { role: "NGO" },
      select: { id: true, name: true, email: true },
    });
    res.json(ngos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
