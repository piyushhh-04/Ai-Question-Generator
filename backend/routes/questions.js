import express from 'express';
import { body, validationResult } from 'express-validator';
import { protect } from '../middleware/auth.js';
import Question from '../models/Question.js';
import Subject from '../models/Subject.js';
import Topic from '../models/Topic.js';

const router = express.Router();

const getGroqApiKey = () => process.env.GROQ_API_KEY?.trim();
const getGroqModel = () => process.env.GROQ_MODEL?.trim() || 'llama-3.1-8b-instant';

const escapeRegex = (value = '') => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeTFAnswer = (value = '') => {
  const normalized = String(value || '').trim().toLowerCase();
  if (normalized === 'true') return 'True';
  if (normalized === 'false') return 'False';
  return '';
};

function createGroqError(response, payload) {
  const providerMessage = payload?.error?.message || 'Groq request failed';
  const providerStatus = payload?.error?.type || payload?.error?.code || null;
  const statusCode = response.status;

  let message = providerMessage;
  let code = 'GROQ_REQUEST_FAILED';

  if (statusCode === 429 || providerStatus === 'rate_limit_exceeded' || providerStatus === 'insufficient_quota') {
    code = 'GROQ_QUOTA_EXCEEDED';
    message = `Groq rejected the request with rate-limit or quota restrictions on the configured project. Upstream message: ${providerMessage}`;
  } else if (statusCode === 401 || statusCode === 403 || providerStatus === 'authentication_error' || providerStatus === 'invalid_api_key') {
    code = 'GROQ_PERMISSION_DENIED';
    message = `Groq denied access for the configured key or project. Check that the key is valid and permitted to use the selected model. Upstream message: ${providerMessage}`;
  } else if (statusCode === 400 || providerStatus === 'invalid_request_error') {
    code = 'GROQ_INVALID_REQUEST';
    message = `Groq rejected the request as invalid. Check the configured model and request payload. Upstream message: ${providerMessage}`;
  }

  const error = new Error(message);
  error.code = code;
  error.provider = 'groq';
  error.providerStatus = providerStatus;
  error.statusCode = statusCode;
  return error;
}

function parseGeneratedQuestions(payload) {
  let cleaned = payload;
  if (typeof payload === 'string') {
    const firstBrace = payload.indexOf('{');
    const firstBracket = payload.indexOf('[');
    let startIdx = Math.min(firstBrace !== -1 ? firstBrace : Infinity, firstBracket !== -1 ? firstBracket : Infinity);
    
    const lastBrace = payload.lastIndexOf('}');
    const lastBracket = payload.lastIndexOf(']');
    let endIdx = Math.max(lastBrace, lastBracket);

    if (startIdx !== Infinity && endIdx !== -1 && endIdx >= startIdx) {
      cleaned = payload.substring(startIdx, endIdx + 1);
    } else {
      cleaned = payload.replace(/```json\s*|```/gi, '').trim();
    }
  }

  let parsed = cleaned;
  if (typeof cleaned === 'string') {
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      return [];
    }
  }

  if (Array.isArray(parsed)) return parsed;
  if (Array.isArray(parsed?.questions)) return parsed.questions;
  return parsed && typeof parsed === 'object' ? [parsed] : [];
}

async function generateQuestionsWithGroq({ subject, topic, type, count, marks }) {
  const groqApiKey = getGroqApiKey();
  if (!groqApiKey) {
    throw new Error('Groq API key not configured. Add GROQ_API_KEY to backend .env');
  }

  const typeInstructions = {
    mcq: 'Each question must include exactly 4 options and correctAnswer must match one option exactly.',
    short: 'Set options to [] and provide a concise model answer in correctAnswer.',
    long: 'Set options to [] and provide a complete model answer in correctAnswer.',
    'true-false': 'Set options to ["True", "False"] and correctAnswer to either "True" or "False".'
  };

  const prompt = [
    `Generate exactly ${count} ${type.toUpperCase()} questions for the subject "${subject}"${topic ? ` on the topic "${topic}"` : ''}.`,
    `Each question should be worth ${marks} marks.`,
    typeInstructions[type] || 'Set options to [] and provide a concise correctAnswer.',
    'Return only valid JSON with no markdown, code fences, or explanation.',
    'Return a JSON object with a single `questions` array.',
    'Use this shape exactly:',
    '{"questions":[{"text":"Question text","options":["Option 1","Option 2","Option 3","Option 4"],"correctAnswer":"Exact answer text"}]}'
  ].join(' ');

  const response = await fetch(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${groqApiKey}`
      },
      body: JSON.stringify({
        model: getGroqModel(),
        temperature: 0.4,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 'You generate educational assessment questions and must respond with valid JSON only. The JSON must contain a "questions" array containing exactly the requested format.'
          },
          {
            role: 'user',
            content: prompt
          }
        ]
      })
    }
  );

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw createGroqError(response, data);
  }

  const text = data?.choices?.[0]?.message?.content?.trim();

  if (!text) {
    throw new Error('Groq returned an empty response');
  }

  const parsed = parseGeneratedQuestions(text);
  if (!parsed.length) {
    throw new Error('Groq returned invalid question data');
  }

  return parsed;
}

router.get('/', protect, async (req, res) => {
  try {
    const { subject, type, topic, difficulty } = req.query;
    const filter = { createdBy: req.user._id };
    if (subject) filter.subject = subject;
    if (type) filter.type = type;
    if (topic) filter.topic = topic;
    if (difficulty) filter.difficulty = difficulty;

    const questions = await Question.find(filter)
      .populate('subject', 'name')
      .populate('topic', 'name')
      .sort({ createdAt: -1 });
    res.json(questions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', protect, [
  body('text').trim().notEmpty(),
  body('type').isIn(['mcq', 'short', 'long', 'true-false']),
  body('marks').isInt({ min: 1, max: 100 }),
  body('subject').isMongoId(),
  body('topic').optional().isMongoId(),
  body('options').optional().isArray(),
  body('correctAnswer').optional({ values: 'falsy' }).trim(),
  body('options').custom((options, { req }) => {
    if (req.body.type !== 'mcq') return true;
    if (!Array.isArray(options) || options.length !== 4) {
      throw new Error('MCQ questions must include exactly 4 options');
    }
    const cleaned = options.map((option) => String(option || '').trim()).filter(Boolean);
    if (cleaned.length !== 4) {
      throw new Error('MCQ options cannot be empty');
    }
    return true;
  }),
  body('correctAnswer').custom((value, { req }) => {
    const cleanedValue = String(value || '').trim();
    if (req.body.type === 'mcq') {
      const options = Array.isArray(req.body.options)
        ? req.body.options.map((option) => String(option || '').trim()).filter(Boolean)
        : [];
      if (!cleanedValue) throw new Error('MCQ questions require a correctAnswer');
      if (!options.includes(cleanedValue)) throw new Error('MCQ correctAnswer must match one option exactly');
    }

    if (req.body.type === 'true-false') {
      if (!normalizeTFAnswer(cleanedValue)) throw new Error('True/False correctAnswer must be True or False');
    }
    return true;
  }),
  body('difficulty').optional().isIn(['easy', 'medium', 'hard'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const subjectDoc = await Subject.findOne({ _id: req.body.subject, createdBy: req.user._id });
    if (!subjectDoc) return res.status(404).json({ error: 'Subject not found' });

    if (req.body.topic) {
      const topic = await Topic.findOne({ _id: req.body.topic, subject: subjectDoc._id });
      if (!topic) return res.status(400).json({ error: 'Topic is invalid for the selected subject' });
    }

    const normalizedType = req.body.type;
    const normalizedOptions = normalizedType === 'mcq'
      ? req.body.options.map((option) => String(option).trim())
      : normalizedType === 'true-false'
        ? ['True', 'False']
        : [];
    const normalizedAnswer = normalizedType === 'true-false'
      ? normalizeTFAnswer(req.body.correctAnswer)
      : String(req.body.correctAnswer || '').trim();

    const question = await Question.create({
      ...req.body,
      type: normalizedType,
      options: normalizedOptions,
      correctAnswer: normalizedAnswer,
      createdBy: req.user._id
    });
    res.status(201).json(question);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/generate', protect, [
  body('subject').optional({ values: 'falsy' }).trim(),
  body('subjectId').optional({ values: 'falsy' }).isMongoId(),
  body('topic').optional({ values: 'falsy' }).trim(),
  body('type').optional().isIn(['mcq', 'short', 'long', 'true-false']),
  body('count').optional().isInt({ min: 1, max: 10 }),
  body('marks').optional().isInt({ min: 1, max: 10 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { subject, subjectId, topic, type = 'mcq', count = 3, marks = 2 } = req.body;
    if (!subjectId && !subject) {
      return res.status(400).json({ error: 'Subject is required' });
    }

    const subjectDoc = subjectId
      ? await Subject.findOne({ _id: subjectId, createdBy: req.user._id })
      : await Subject.findOne({
          createdBy: req.user._id,
          name: new RegExp(escapeRegex(subject), 'i')
        });
    if (!subjectDoc) return res.status(400).json({ error: 'Subject not found. Create the subject first.' });

    const generated = await generateQuestionsWithGroq({
      subject: subjectDoc.name,
      topic,
      type,
      count,
      marks
    });

    const questionsToInsert = generated
      .map((question) => ({
        text: String(question.text || question.question || '').trim(),
        type,
        marks,
        subject: subjectDoc._id,
        options: type === 'mcq'
          ? (Array.isArray(question.options) ? question.options.map((option) => String(option).trim()).filter(Boolean).slice(0, 4) : [])
          : type === 'true-false'
            ? ['True', 'False']
            : [],
        correctAnswer: type === 'true-false'
          ? (normalizeTFAnswer(question.correctAnswer || question.answer) || 'True')
          : String(question.correctAnswer || question.answer || '').trim(),
        createdBy: req.user._id
      }))
      .map((question) => {
        if (question.type === 'mcq' && question.options.length === 4 && !question.options.includes(question.correctAnswer)) {
          return { ...question, correctAnswer: question.options[0] };
        }
        return question;
      })
      .filter((question) => question.text)
      .filter((question) => question.type !== 'mcq' || question.options.length === 4);

    if (!questionsToInsert.length) {
      return res.status(502).json({ error: 'Groq did not return any usable questions' });
    }

    const questions = await Question.insertMany(questionsToInsert);

    res.status(201).json(questions);
  } catch (err) {
    console.error(err);
    const status = err.provider === 'groq' ? (err.statusCode || 502) : 500;
    res.status(status).json({
      error: err.message,
      code: err.code,
      provider: err.provider,
      providerStatus: err.providerStatus,
      providerHttpStatus: err.statusCode
    });
  }
});

export default router;
