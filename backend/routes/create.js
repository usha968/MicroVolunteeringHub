// routes/createAdmin.js
const express = require('express');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const router = express.Router();

router.post('/create', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password required' });

    const hashedPassword = bcrypt.hashSync(password, 10);

    const admin = await prisma.user.create({
      data: {
        name: 'SuperAdmin',
        email,
        password: hashedPassword,
        role: 'ADMIN',
        skills: [],
        badges: []
      }
    });

    res.status(201).json({ message: 'Admin created', admin: { id: admin.id, email: admin.email } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;