const express = require('express');
const { verifyToken, authorize } = require('../middleware/auth');
const db = require('../config/db');
const logger = require('../utils/logger');

const router = express.Router();

// List pending users (students and faculty)
router.get('/pending', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const pendingStudents = await db.query('SELECT id, name, email, created_at FROM students WHERE approved = 0');
    const pendingFaculty = await db.query('SELECT id, name, email, department, created_at FROM faculty WHERE approved = 0');

    res.json({
      success: true,
      students: pendingStudents,
      faculty: pendingFaculty
    });
  } catch (error) {
    logger.error('Get pending users error:', error);
    res.status(500).json({ error: 'Failed to fetch pending users' });
  }
});

// Approve a user: body { role: 'student'|'faculty', id: number }
router.post('/approve', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const { role, id } = req.body;
    if (!role || !['student', 'faculty'].includes(role) || !id) {
      return res.status(400).json({ error: 'Invalid payload' });
    }

    const table = role === 'student' ? 'students' : 'faculty';
    const result = await db.query(`UPDATE ${table} SET approved = 1 WHERE id = ?`, [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    logger.info(`User approved: ${role} id=${id} by admin ${req.user.email}`);

    res.json({ success: true, message: 'User approved' });
  } catch (error) {
    logger.error('Approve user error:', error);
    res.status(500).json({ error: 'Failed to approve user' });
  }
});

module.exports = router;
