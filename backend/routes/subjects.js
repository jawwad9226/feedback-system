const express = require('express');
const { verifyToken, authorize } = require('../middleware/auth');
const db = require('../config/db');
const logger = require('../utils/logger');

const router = express.Router();

// Get all subjects (accessible to all authenticated users)
router.get('/', verifyToken, async (req, res) => {
  try {
    const subjects = await db.query(
      'SELECT id, name, description, created_at FROM subjects ORDER BY name ASC'
    );

    res.json({
      success: true,
      subjects: subjects
    });
  } catch (error) {
    logger.error('Get subjects error:', error);
    res.status(500).json({ error: 'Failed to fetch subjects' });
  }
});

// Get single subject by ID
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const subject = await db.query(
      'SELECT * FROM subjects WHERE id = ?',
      [id]
    );

    if (subject.length === 0) {
      return res.status(404).json({ error: 'Subject not found' });
    }

    res.json({
      success: true,
      subject: subject[0]
    });
  } catch (error) {
    logger.error('Get subject error:', error);
    res.status(500).json({ error: 'Failed to fetch subject' });
  }
});

// Create new subject (Admin only)
router.post('/', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ error: 'Subject name is required' });
    }

    // Check if subject already exists
    const existing = await db.query(
      'SELECT id FROM subjects WHERE name = ?',
      [name]
    );

    if (existing.length > 0) {
      return res.status(409).json({ error: 'Subject already exists' });
    }

    const result = await db.query(
      'INSERT INTO subjects (name, description) VALUES (?, ?)',
      [name, description || '']
    );

    logger.info(`New subject created: ${name} by admin ${req.user.email}`);

    res.status(201).json({
      success: true,
      message: 'Subject created successfully',
      id: result.insertId
    });
  } catch (error) {
    logger.error('Create subject error:', error);
    res.status(500).json({ error: 'Failed to create subject' });
  }
});

// Update subject (Admin only)
router.put('/:id', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ error: 'Subject name is required' });
    }

    const result = await db.query(
      'UPDATE subjects SET name = ?, description = ? WHERE id = ?',
      [name, description || '', id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Subject not found' });
    }

    logger.info(`Subject updated: ${name} (ID: ${id})`);

    res.json({
      success: true,
      message: 'Subject updated successfully'
    });
  } catch (error) {
    logger.error('Update subject error:', error);
    res.status(500).json({ error: 'Failed to update subject' });
  }
});

// Delete subject (Admin only)
router.delete('/:id', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const { id } = req.params;

    // Check if subject has feedback
    const feedback = await db.query(
      'SELECT COUNT(*) as count FROM feedback WHERE subject_id = ?',
      [id]
    );

    if (feedback[0].count > 0) {
      return res.status(409).json({ 
        error: 'Cannot delete subject with existing feedback',
        feedbackCount: feedback[0].count
      });
    }

    const result = await db.query('DELETE FROM subjects WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Subject not found' });
    }

    logger.info(`Subject deleted: ID ${id} by admin ${req.user.email}`);

    res.json({
      success: true,
      message: 'Subject deleted successfully'
    });
  } catch (error) {
    logger.error('Delete subject error:', error);
    res.status(500).json({ error: 'Failed to delete subject' });
  }
});

module.exports = router;
