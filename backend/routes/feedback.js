const express = require('express');
const { body, validationResult } = require('express-validator');
const { verifyToken, authorize } = require('../middleware/auth');
const db = require('../config/db');
const logger = require('../utils/logger');

const router = express.Router();

// Validation for feedback submission
const feedbackValidation = [
  body('subject_id').isInt({ min: 1 }),
  body('rating').isInt({ min: 1, max: 5 }),
  body('suggestion').optional().trim()
];

// Submit feedback (Student only)
router.post('/', verifyToken, authorize('student'), feedbackValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { subject_id, rating, suggestion } = req.body;
    const student_id = req.user.id;

    // Check if subject exists
    const subject = await db.query(
      'SELECT id FROM subjects WHERE id = ?',
      [subject_id]
    );

    if (subject.length === 0) {
      return res.status(404).json({ error: 'Subject not found' });
    }

    // Check if student already submitted feedback for this subject
    const existing = await db.query(
      'SELECT id FROM feedback WHERE student_id = ? AND subject_id = ?',
      [student_id, subject_id]
    );

    if (existing.length > 0) {
      return res.status(409).json({ 
        error: 'You have already submitted feedback for this subject',
        canUpdate: true
      });
    }

    // Insert feedback
    const result = await db.query(
      'INSERT INTO feedback (student_id, subject_id, rating, suggestion) VALUES (?, ?, ?, ?)',
      [student_id, subject_id, rating, suggestion || '']
    );

    logger.info(`New feedback submitted by student ${student_id} for subject ${subject_id}`);

    res.status(201).json({
      success: true,
      message: 'Feedback submitted successfully',
      feedbackId: result.insertId
    });
  } catch (error) {
    logger.error('Submit feedback error:', error);
    res.status(500).json({ error: 'Failed to submit feedback' });
  }
});

// Get all feedback (Faculty and Admin only)
router.get('/', verifyToken, authorize('faculty', 'admin'), async (req, res) => {
  try {
    const { subject_id, rating, limit = 100 } = req.query;

    let query = `
      SELECT 
        f.id,
        f.rating,
        f.suggestion,
        f.created_at,
        s.name as student_name,
        s.email as student_email,
        sub.name as subject_name,
        sub.id as subject_id
      FROM feedback f
      JOIN students s ON f.student_id = s.id
      JOIN subjects sub ON f.subject_id = sub.id
      WHERE 1=1
    `;
    const params = [];

    if (subject_id) {
      query += ' AND f.subject_id = ?';
      params.push(subject_id);
    }

    if (rating) {
      query += ' AND f.rating = ?';
      params.push(rating);
    }

    query += ' ORDER BY f.created_at DESC LIMIT ?';
    params.push(parseInt(limit));

    const feedback = await db.query(query, params);

    res.json({
      success: true,
      count: feedback.length,
      feedback: feedback
    });
  } catch (error) {
    logger.error('Get feedback error:', error);
    res.status(500).json({ error: 'Failed to fetch feedback' });
  }
});

// Get feedback summary (all authenticated users)
router.get('/summary', verifyToken, async (req, res) => {
  try {
    const summary = await db.query(`
      SELECT * FROM feedback_summary ORDER BY average_rating DESC
    `);

    res.json({
      success: true,
      summary
    });
  } catch (error) {
    logger.error('Get feedback summary error:', error);
    res.status(500).json({ error: 'Failed to fetch feedback summary' });
  }
});

// Get feedback by student (Student can see own, Faculty/Admin can see all)
router.get('/student/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Students can only view their own feedback
    if (req.user.role === 'student' && req.user.id != id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const feedback = await db.query(`
      SELECT 
        f.id,
        f.rating,
        f.suggestion,
        f.created_at,
        sub.name as subject_name
      FROM feedback f
      JOIN subjects sub ON f.subject_id = sub.id
      WHERE f.student_id = ?
      ORDER BY f.created_at DESC
    `, [id]);

    res.json({
      success: true,
      count: feedback.length,
      feedback
    });
  } catch (error) {
    logger.error('Get student feedback error:', error);
    res.status(500).json({ error: 'Failed to fetch student feedback' });
  }
});

// Update feedback (Student only - their own feedback)
router.put('/:id', verifyToken, authorize('student'), feedbackValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { subject_id, rating, suggestion } = req.body;
    const student_id = req.user.id;

    // Check if feedback exists and belongs to student
    const existing = await db.query(
      'SELECT id FROM feedback WHERE id = ? AND student_id = ?',
      [id, student_id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ error: 'Feedback not found or access denied' });
    }

    // Update feedback
    await db.query(
      'UPDATE feedback SET subject_id = ?, rating = ?, suggestion = ? WHERE id = ?',
      [subject_id, rating, suggestion || '', id]
    );

    logger.info(`Feedback updated: ID ${id} by student ${student_id}`);

    res.json({
      success: true,
      message: 'Feedback updated successfully'
    });
  } catch (error) {
    logger.error('Update feedback error:', error);
    res.status(500).json({ error: 'Failed to update feedback' });
  }
});

// Delete feedback (Admin only, or student can delete their own)
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user.role === 'student') {
      // Students can only delete their own feedback
      const [existing] = await db.query(
        'SELECT id FROM feedback WHERE id = ? AND student_id = ?',
        [id, req.user.id]
      );

      if (existing.length === 0) {
        return res.status(404).json({ error: 'Feedback not found or access denied' });
      }
    }

    const result = await db.query('DELETE FROM feedback WHERE id = ?', [id]);

    if (!result || result.affectedRows === 0) {
      return res.status(404).json({ error: 'Feedback not found' });
    }

    logger.info(`Feedback deleted: ID ${id} by ${req.user.role} ${req.user.email}`);

    res.json({
      success: true,
      message: 'Feedback deleted successfully'
    });
  } catch (error) {
    logger.error('Delete feedback error:', error);
    res.status(500).json({ error: 'Failed to delete feedback' });
  }
});

// Get statistics (Admin only)
router.get('/stats/overview', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const stats = await db.query(`
      SELECT 
        (SELECT COUNT(*) FROM students) as total_students,
        (SELECT COUNT(*) FROM faculty) as total_faculty,
        (SELECT COUNT(*) FROM subjects) as total_subjects,
        (SELECT COUNT(*) FROM feedback) as total_feedbacks,
        (SELECT COALESCE(ROUND(AVG(rating), 2), 0.0) FROM feedback) as overall_avg_rating
    `);

    // db.query returns an array of rows; return the first row if present
    res.json({
      success: true,
      stats: (stats && stats[0]) ? stats[0] : {
        total_students: 0,
        total_faculty: 0,
        total_subjects: 0,
        total_feedbacks: 0,
        overall_avg_rating: 0.0
      }
    });
  } catch (error) {
    logger.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

module.exports = router;
