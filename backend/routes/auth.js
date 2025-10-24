const express = require('express');
const bcrypt = require('bcrypt');
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const { generateToken } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

// Validation middleware
const registerValidation = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('name').trim().notEmpty(),
  body('role').isIn(['student', 'faculty'])
];

// Login no longer requires role selection; we'll infer role from DB
const loginValidation = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty()
];

// Register new user
router.post('/register', registerValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

  const { name, email, password, role } = req.body;
  const table = role === 'student' ? 'students' : 'faculty';

    // Check if user exists
    const existing = await db.query(
      `SELECT id FROM ${table} WHERE email = ?`,
      [email]
    );

    if (existing.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user
    // New registrations require admin approval; set approved=0
    const result = await db.query(
      `INSERT INTO ${table} (name, email, password, approved) VALUES (?, ?, ?, 0)`,
      [name, email, hashedPassword]
    );

    logger.info(`New ${role} registered: ${email}`);

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      userId: result.insertId
    });
  } catch (error) {
    logger.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login
router.post('/login', loginValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    // Try to find user in order: admins -> faculty -> students
    const adminRows = await db.query('SELECT * FROM admins WHERE email = ? LIMIT 1', [email]);
    const facultyRows = await db.query('SELECT * FROM faculty WHERE email = ? LIMIT 1', [email]);
    const studentRows = await db.query('SELECT * FROM students WHERE email = ? LIMIT 1', [email]);

    let user = null;
    let role = null;

    if (adminRows.length > 0) {
      user = adminRows[0];
      role = 'admin';
    } else if (facultyRows.length > 0) {
      user = facultyRows[0];
      role = 'faculty';
    } else if (studentRows.length > 0) {
      user = studentRows[0];
      role = 'student';
    } else {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check approval
    if (!user.approved) {
      return res.status(403).json({ error: 'Account pending admin approval' });
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate token
    const token = generateToken({ id: user.id, email: user.email, role });

    logger.info(`User logged in: ${email} (${role})`);

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role
      }
    });
  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

module.exports = router;
