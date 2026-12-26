import express from 'express';
import { body, validationResult } from 'express-validator';
import { protect } from '../middleware/auth.js';
import Paper from '../models/Paper.js';
import Question from '../models/Question.js';
import Subject from '../models/Subject.js';

const router = express.Router();

router.get('/', protect, async (req, res) => {
  try {
    const papers = await Paper.find({ createdBy: req.user._id })
      .populate('subject', 'name')
      .populate('questions')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });
    res.json(papers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', protect, [
  body('title').trim().notEmpty(),
  body('subject').isMongoId(),
  body('totalMarks').isNumeric(),
  body('duration').optional().isNumeric(),
  body('questions').optional().isArray()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const subject = await Subject.findOne({ _id: req.body.subject, createdBy: req.user._id });
    if (!subject) return res.status(404).json({ error: 'Subject not found' });

    if (Array.isArray(req.body.questions) && req.body.questions.length) {
      const ownedCount = await Question.countDocuments({
        _id: { $in: req.body.questions },
        createdBy: req.user._id
      });
      if (ownedCount !== req.body.questions.length) {
        return res.status(400).json({ error: 'One or more questions are invalid for this user' });
      }
    }

    const paper = await Paper.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json(paper);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/auto-generate', protect, [
  body('title').trim().notEmpty(),
  body('subject').isMongoId(),
  body('totalMarks').isNumeric(),
  body('duration').optional().isNumeric(),
  body('questionTypes').optional().isObject()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { title, subject, totalMarks, duration = 60, questionTypes } = req.body;
    const subjectDoc = await Subject.findOne({ _id: subject, createdBy: req.user._id });
    if (!subjectDoc) return res.status(404).json({ error: 'Subject not found' });

    const types = questionTypes || { mcq: 5, short: 3, long: 2 };
    const marksMap = { mcq: 2, short: 5, long: 10 };

    let remainingMarks = totalMarks;
    const selectedIds = [];

    for (const [type, count] of Object.entries(types)) {
      const marks = marksMap[type] || 2;
      const questions = await Question.find({ subject, type, createdBy: req.user._id })
        .limit(count * 3)
        .then(qs => qs.sort(() => Math.random() - 0.5).slice(0, count));

      for (const q of questions) {
        if (remainingMarks >= q.marks) {
          selectedIds.push(q._id);
          remainingMarks -= q.marks;
        }
      }
    }

    const paper = await Paper.create({
      title,
      subject,
      totalMarks,
      duration,
      questions: selectedIds,
      createdBy: req.user._id
    });

    const populated = await Paper.findById(paper._id).populate('questions').populate('subject', 'name');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', protect, async (req, res) => {
  try {
    const paper = await Paper.findOne({ _id: req.params.id, createdBy: req.user._id })
      .populate('subject', 'name')
      .populate('questions')
      .populate('createdBy', 'name');
    if (!paper) return res.status(404).json({ error: 'Paper not found' });
    res.json(paper);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
