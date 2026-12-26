import express from 'express';
import { body, validationResult } from 'express-validator';
import { protect } from '../middleware/auth.js';
import Subject from '../models/Subject.js';
import Topic from '../models/Topic.js';

const router = express.Router();

const normalizeSubjectName = (value = '') => value.replace(/\s+/g, ' ').trim();

const escapeRegex = (value = '') => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', protect, async (req, res) => {
  try {
    const subjects = await Subject.find({ createdBy: req.user._id })
      .populate('createdBy', 'name')
      .sort({ name: 1 });
    res.json(subjects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', protect, [
  body('name').trim().notEmpty(),
  body('code').optional().trim(),
  body('description').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const name = normalizeSubjectName(req.body.name);
    const existing = await Subject.findOne({
      createdBy: req.user._id,
      name: new RegExp(`^${escapeRegex(name)}$`, 'i')
    });
    if (existing) {
      return res.status(409).json({ error: 'Subject already exists' });
    }

    const subject = await Subject.create({
      ...req.body,
      name,
      createdBy: req.user._id
    });
    res.status(201).json(subject);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id/topics', protect, async (req, res) => {
  try {
    const subject = await Subject.findOne({ _id: req.params.id, createdBy: req.user._id });
    if (!subject) return res.status(404).json({ error: 'Subject not found' });

    const topics = await Topic.find({ subject: req.params.id }).sort({ name: 1 });
    res.json(topics);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/topics', protect, [
  body('name').trim().notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const subject = await Subject.findOne({ _id: req.params.id, createdBy: req.user._id });
    if (!subject) return res.status(404).json({ error: 'Subject not found' });

    const topic = await Topic.create({ name: req.body.name, subject: req.params.id });
    res.status(201).json(topic);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
