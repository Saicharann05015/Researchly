const Survey = require('../models/Survey');
const Response = require('../models/Response');

// ─── Helpers ────────────────────────────────────────────────────────────────

// Escape CSV formula injection: Excel/Sheets treat =, +, -, @, |, % as formula triggers
const escapeCsvValue = (val) => {
  if (val === null || val === undefined) return '';
  const str = String(val);
  // If the cell starts with a dangerous character, prefix with a tab to neutralise it
  if (/^[=+\-@|%]/.test(str)) return `\t${str}`;
  return str;
};

// Validate that a string looks like a valid email
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// Validate answer value type against the question type
const VALID_ANSWER_TYPES = {
  single_choice: (v) => typeof v === 'string' && v.trim().length > 0,
  yes_no: (v) => v === 'Yes' || v === 'No',
  rating: (v) => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 10,
  price: (v) => typeof v === 'number' || typeof v === 'string',
  short_text: (v) => typeof v === 'string',
  multiple_choice: (v) => Array.isArray(v) && v.length > 0 && v.every((i) => typeof i === 'string'),
};

// Validate answers against the actual published survey questions
const validateAnswers = (answers, questions) => {
  const questionMap = new Map(questions.map((q) => [String(q._id), q]));
  const errors = [];

  for (const { questionId, value } of answers) {
    if (typeof questionId !== 'string') {
      errors.push(`Invalid questionId type.`);
      continue;
    }
    const q = questionMap.get(questionId);
    if (!q) {
      errors.push(`Unknown question: ${questionId}`);
      continue;
    }

    const typeValidator = VALID_ANSWER_TYPES[q.type];
    if (!typeValidator) {
      errors.push(`Unsupported question type: ${q.type}`);
      continue;
    }

    if (!typeValidator(value)) {
      errors.push(`Invalid answer type for question "${q.text}"`);
      continue;
    }

    // For choice types, verify selected option(s) are allowed
    if (['single_choice', 'price'].includes(q.type)) {
      const allowed = q.options.map((o) => o.label);
      if (!allowed.includes(value)) {
        errors.push(`Invalid option for question "${q.text}"`);
      }
    }

    if (q.type === 'multiple_choice') {
      const allowed = q.options.map((o) => o.label);
      const invalid = value.filter((v) => !allowed.includes(v));
      if (invalid.length > 0) {
        errors.push(`Invalid options for question "${q.text}": ${invalid.join(', ')}`);
      }
    }

    if (q.type === 'yes_no') {
      if (value !== 'Yes' && value !== 'No') {
        errors.push(`Invalid yes/no answer for question "${q.text}"`);
      }
    }

    // Short text: enforce length
    if (q.type === 'short_text') {
      const maxLen = q.maxLength || 500;
      if (typeof value === 'string' && value.length > maxLen) {
        errors.push(`Answer for "${q.text}" exceeds the maximum ${maxLen} characters.`);
      }
    }

    // Rating: validate against ratingScale
    if (q.type === 'rating') {
      const scale = q.ratingScale || 5;
      if (typeof value !== 'number' || value < 1 || value > scale) {
        errors.push(`Rating for "${q.text}" must be between 1 and ${scale}.`);
      }
    }
  }

  return errors;
};

// ─── POST /api/public/surveys/:slug/verify-respondent ───────────────────────
const verifyRespondent = async (req, res) => {
  const { sessionId, respondent } = req.body;

  // Validate sessionId
  if (!sessionId || typeof sessionId !== 'string' || sessionId.length > 128) {
    return res.status(400).json({ success: false, message: 'Invalid session.' });
  }

  const survey = await Survey.findOne({ slug: req.params.slug }).select('_id settings status').lean();

  if (!survey) return res.status(404).json({ success: false, message: 'Survey not found.' });
  if (survey.status !== 'published')
    return res.status(410).json({ success: false, message: 'This survey is not accepting responses.' });

  const limit = survey.settings?.responseLimit || 'unlimited';

  if (limit === 'per_email' && respondent?.email) {
    if (!isValidEmail(respondent.email)) {
      return res.status(400).json({ success: false, message: 'Invalid email address.' });
    }
    const normalizedEmail = respondent.email.trim().toLowerCase();
    const existing = await Response.findOne({
      surveyId: survey._id,
      'respondent.email': normalizedEmail,
      status: 'complete',
    }).select('_id').lean();
    if (existing) {
      return res.status(403).json({
        allowed: false,
        reason: 'email_used',
        message: 'This email has already submitted a response.',
      });
    }
  }

  if (limit === 'per_browser' && sessionId) {
    const existing = await Response.findOne({
      surveyId: survey._id,
      sessionId,
      status: 'complete',
    }).select('_id').lean();
    if (existing) {
      return res.status(403).json({
        allowed: false,
        reason: 'session_used',
        message: 'You have already submitted a response.',
      });
    }
  }

  res.json({ allowed: true });
};

// ─── POST /api/public/surveys/:slug/responses ────────────────────────────────
const submitResponse = async (req, res) => {
  // Only extract known, expected fields — never pass req.body directly to DB
  const { sessionId, answers, startedAt, respondent } = req.body;

  // Validate sessionId
  if (!sessionId || typeof sessionId !== 'string' || sessionId.length > 128) {
    const err = new Error('Session ID is required and must be valid.');
    err.statusCode = 400;
    throw err;
  }

  // answers must be an array
  if (!Array.isArray(answers)) {
    const err = new Error('Answers must be an array.');
    err.statusCode = 400;
    throw err;
  }

  // Load the full survey including questions for validation
  const survey = await Survey.findOne({ slug: req.params.slug }).select(
    '_id status settings questions'
  ).lean();

  if (!survey) {
    const err = new Error('Survey not found.');
    err.statusCode = 404;
    throw err;
  }

  if (survey.status !== 'published') {
    const err = new Error('This research is no longer accepting responses.');
    err.statusCode = 410;
    throw err;
  }

  // ─── Validate answer payload against published questions ──────────────────
  if (answers.length > survey.questions.length) {
    const err = new Error('Too many answers provided.');
    err.statusCode = 400;
    throw err;
  }

  const answerErrors = validateAnswers(answers, survey.questions);
  if (answerErrors.length > 0) {
    const err = new Error(`Answer validation failed: ${answerErrors[0]}`);
    err.statusCode = 400;
    throw err;
  }

  const limit = survey.settings?.responseLimit || 'unlimited';

  // Sanitize respondent — only pick allowed fields, normalize email
  let normalizedRespondent = undefined;
  if (respondent && typeof respondent === 'object') {
    normalizedRespondent = {};
    if (typeof respondent.name === 'string') {
      normalizedRespondent.name = respondent.name.trim().slice(0, 200);
    }
    if (typeof respondent.email === 'string') {
      const emailClean = respondent.email.trim().toLowerCase();
      if (!isValidEmail(emailClean)) {
        const err = new Error('Invalid email address provided.');
        err.statusCode = 400;
        throw err;
      }
      normalizedRespondent.email = emailClean;
    }
    if (typeof respondent.mobile === 'string') {
      normalizedRespondent.mobile = respondent.mobile.trim().slice(0, 20);
    }
  }

  // ─── Duplicate check ──────────────────────────────────────────────────────
  if (limit === 'per_email' && normalizedRespondent?.email) {
    const existing = await Response.findOne({
      surveyId: survey._id,
      'respondent.email': normalizedRespondent.email,
      status: 'complete',
    }).select('_id').lean();
    if (existing) {
      return res.json({ success: true, responseId: existing._id, duplicate: true });
    }
  } else if (limit === 'per_browser') {
    const existing = await Response.findOne({
      surveyId: survey._id,
      sessionId,
      status: 'complete',
    }).select('_id').lean();
    if (existing) {
      return res.json({ success: true, responseId: existing._id, duplicate: true });
    }
  }

  // ─── Calculate duration server-side ──────────────────────────────────────
  const serverNow = new Date();
  let parsedStartedAt = serverNow;
  if (startedAt) {
    const parsed = new Date(startedAt);
    // Reject future dates or clearly invalid dates
    if (!isNaN(parsed.getTime()) && parsed <= serverNow) {
      parsedStartedAt = parsed;
    }
  }
  // Calculate server-side duration, ignoring client value
  let durationSeconds = Math.round((serverNow - parsedStartedAt) / 1000);
  // Cap at 1 hour; anything beyond that is likely a stale tab
  if (durationSeconds < 0 || durationSeconds > 3600) durationSeconds = null;

  // ─── Build clean answers array — only allowed fields ─────────────────────
  const cleanAnswers = answers.map(({ questionId, value }) => ({ questionId, value }));

  const response = await Response.create({
    surveyId: survey._id,
    sessionId,
    respondent: normalizedRespondent,
    answers: cleanAnswers,
    status: 'complete',
    startedAt: parsedStartedAt,
    submittedAt: serverNow,
    durationSeconds,
  });

  res.status(201).json({ success: true, responseId: response._id });
};

// ─── GET /api/surveys/:id/responses ──────────────────────────────────────────
const getResponses = async (req, res) => {
  const { status, page = 1 } = req.query;
  // Cap limit at 100 to prevent memory exhaustion
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const filter = { surveyId: req.params.id };
  if (status && ['partial', 'complete'].includes(status)) {
    filter.status = status;
  }

  const skip = (Math.max(parseInt(page), 1) - 1) * limit;
  const [responses, total] = await Promise.all([
    Response.find(filter)
      .sort({ submittedAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-__v'),
    Response.countDocuments(filter),
  ]);

  res.json({
    success: true,
    responses,
    pagination: {
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
    },
  });
};

// ─── GET /api/surveys/:id/responses/:responseId ───────────────────────────────
const getResponse = async (req, res) => {
  const response = await Response.findOne({
    _id: req.params.responseId,
    surveyId: req.params.id,
  });

  if (!response) {
    const err = new Error('Response not found.');
    err.statusCode = 404;
    throw err;
  }

  res.json({ success: true, response });
};

// ─── GET /api/surveys/:id/analytics ──────────────────────────────────────────
const getAnalytics = async (req, res) => {
  const surveyId = req.params.id;

  const [total, completed, responses] = await Promise.all([
    Response.countDocuments({ surveyId }),
    Response.countDocuments({ surveyId, status: 'complete' }),
    Response.find({ surveyId, status: 'complete' }).select('durationSeconds answers'),
  ]);

  const durationsWithValue = responses
    .map((r) => r.durationSeconds)
    .filter((d) => d !== null && d > 0);
  const avgDuration =
    durationsWithValue.length > 0
      ? Math.round(durationsWithValue.reduce((a, b) => a + b, 0) / durationsWithValue.length)
      : null;

  const questionTally = {};
  responses.forEach((response) => {
    response.answers.forEach(({ questionId, value }) => {
      if (!questionTally[questionId]) questionTally[questionId] = {};
      const values = Array.isArray(value) ? value : [value];
      values.forEach((v) => {
        const key = String(v);
        questionTally[questionId][key] = (questionTally[questionId][key] || 0) + 1;
      });
    });
  });

  res.json({
    success: true,
    analytics: {
      total,
      completed,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
      avgDurationSeconds: avgDuration,
      questionTally,
    },
  });
};

// ─── GET /api/surveys/:id/export ─────────────────────────────────────────────
// Streams CSV to avoid loading all responses into memory at once
const exportCSV = async (req, res) => {
  const survey = await Survey.findById(req.params.id).select('title questions settings ownerId');

  if (!survey) {
    const err = new Error('Survey not found.');
    err.statusCode = 404;
    throw err;
  }

  const sortedQuestions = [...survey.questions].sort((a, b) => a.order - b.order);

  const hasRespondentData = survey.settings?.responseCollection === 'identify';

  // Build header
  const questionHeaders = sortedQuestions.map(
    (q) => `"${escapeCsvValue(q.text).replace(/"/g, '""')}"`
  );
  let baseHeaders = ['Response ID', 'Submitted At', 'Duration (seconds)'];
  if (hasRespondentData) {
    baseHeaders.push('Name', 'Email', 'Mobile');
  }

  const safeTitle = survey.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${safeTitle}_responses.csv"`);
  // Prevent browsers caching sensitive data exports
  res.setHeader('Cache-Control', 'no-store');

  // Write header
  res.write([...baseHeaders, ...questionHeaders].join(',') + '\n');

  // Stream responses in batches of 200 to limit memory pressure
  const BATCH_SIZE = 200;
  let skip = 0;
  let hasMore = true;

  while (hasMore) {
    const responses = await Response.find({ surveyId: req.params.id, status: 'complete' })
      .sort({ submittedAt: 1 })
      .skip(skip)
      .limit(BATCH_SIZE)
      .lean();

    if (responses.length < BATCH_SIZE) hasMore = false;
    skip += BATCH_SIZE;

    for (const resp of responses) {
      const answerMap = {};
      (resp.answers || []).forEach(({ questionId, value }) => {
        answerMap[questionId] = Array.isArray(value) ? value.join('; ') : String(value);
      });

      const questionValues = sortedQuestions.map((q) => {
        const raw = answerMap[q._id.toString()] || '';
        const safe = escapeCsvValue(raw).replace(/"/g, '""');
        return `"${safe}"`;
      });

      let baseValues = [
        resp._id,
        resp.submittedAt ? new Date(resp.submittedAt).toISOString() : '',
        resp.durationSeconds ?? '',
      ];

      if (hasRespondentData) {
        baseValues.push(
          `"${escapeCsvValue(resp.respondent?.name || '').replace(/"/g, '""')}"`,
          `"${escapeCsvValue(resp.respondent?.email || '').replace(/"/g, '""')}"`,
          `"${escapeCsvValue(resp.respondent?.mobile || '').replace(/"/g, '""')}"`
        );
      }

      res.write([...baseValues, ...questionValues].join(',') + '\n');
    }
  }

  res.end();
};

module.exports = {
  submitResponse,
  verifyRespondent,
  getResponses,
  getResponse,
  getAnalytics,
  exportCSV,
};
