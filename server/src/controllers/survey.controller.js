const Survey = require('../models/Survey');
const { generateUniqueSlug, validateCustomSlug } = require('../utils/slugify');
const { v4: uuidv4 } = require('uuid');

// ─── Input length constants ──────────────────────────────────────────────────
const LIMITS = {
  TITLE: 200,
  DESCRIPTION: 1000,
  OBJECTIVE: 1000,
  QUESTION_TEXT: 500,
  QUESTION_DESCRIPTION: 500,
  OPTION_LABEL: 200,
  MAX_QUESTIONS: 50,
  MAX_OPTIONS: 20,
};

// Helper — ensure the requesting user owns the survey
const assertOwner = (survey, userId) => {
  if (!survey.ownerId.equals(userId)) {
    const err = new Error('You do not have permission to access this survey.');
    err.statusCode = 403;
    throw err;
  }
};

// Helper — validate question structure and length limits
const validateQuestion = (q, idx) => {
  const n = idx + 1;
  if (!q.text || typeof q.text !== 'string' || !q.text.trim()) {
    throw Object.assign(new Error(`Question ${n}: text is required.`), { statusCode: 400 });
  }
  if (q.text.trim().length > LIMITS.QUESTION_TEXT) {
    throw Object.assign(new Error(`Question ${n}: text exceeds ${LIMITS.QUESTION_TEXT} characters.`), { statusCode: 400 });
  }
  if (q.description && q.description.length > LIMITS.QUESTION_DESCRIPTION) {
    throw Object.assign(new Error(`Question ${n}: description exceeds ${LIMITS.QUESTION_DESCRIPTION} characters.`), { statusCode: 400 });
  }

  const ALLOWED_TYPES = ['single_choice', 'multiple_choice', 'yes_no', 'rating', 'price', 'short_text'];
  if (!ALLOWED_TYPES.includes(q.type)) {
    throw Object.assign(new Error(`Question ${n}: invalid type "${q.type}".`), { statusCode: 400 });
  }

  if (['single_choice', 'multiple_choice', 'price'].includes(q.type)) {
    if (!Array.isArray(q.options) || q.options.length < 2) {
      throw Object.assign(new Error(`Question ${n}: requires at least 2 options.`), { statusCode: 400 });
    }
    if (q.options.length > LIMITS.MAX_OPTIONS) {
      throw Object.assign(new Error(`Question ${n}: exceeds maximum of ${LIMITS.MAX_OPTIONS} options.`), { statusCode: 400 });
    }
    for (const opt of q.options) {
      if (!opt.label || typeof opt.label !== 'string' || !opt.label.trim()) {
        throw Object.assign(new Error(`Question ${n}: option label is required.`), { statusCode: 400 });
      }
      if (opt.label.trim().length > LIMITS.OPTION_LABEL) {
        throw Object.assign(new Error(`Question ${n}: option label exceeds ${LIMITS.OPTION_LABEL} characters.`), { statusCode: 400 });
      }
    }
  }
};

// GET /api/surveys
const getSurveys = async (req, res) => {
  const surveys = await Survey.find({ ownerId: req.user._id })
    .select('-questions')
    .sort({ createdAt: -1 });

  res.json({ success: true, surveys });
};

// POST /api/surveys
const createSurvey = async (req, res) => {
  // Explicitly extract only allowed fields — never spread req.body
  const { title, description, objective, estimatedTime } = req.body;

  if (!title || typeof title !== 'string' || !title.trim()) {
    const err = new Error('Survey title is required.');
    err.statusCode = 400;
    throw err;
  }
  if (title.trim().length > LIMITS.TITLE) {
    const err = new Error(`Title cannot exceed ${LIMITS.TITLE} characters.`);
    err.statusCode = 400;
    throw err;
  }
  if (description && description.length > LIMITS.DESCRIPTION) {
    const err = new Error(`Description cannot exceed ${LIMITS.DESCRIPTION} characters.`);
    err.statusCode = 400;
    throw err;
  }

  const slug = await generateUniqueSlug(title);

  const survey = await Survey.create({
    ownerId: req.user._id, // Never from req.body
    title: title.trim(),
    description: typeof description === 'string' ? description.trim() : '',
    objective: typeof objective === 'string' ? objective.trim() : '',
    estimatedTime: typeof estimatedTime === 'number' ? Math.max(0, estimatedTime) : 60,
    slug,
  });

  res.status(201).json({ success: true, survey });
};

// GET /api/surveys/:id
const getSurvey = async (req, res) => {
  const survey = await Survey.findById(req.params.id);

  if (!survey) {
    const err = new Error('Survey not found.');
    err.statusCode = 404;
    throw err;
  }

  assertOwner(survey, req.user._id);

  res.json({ success: true, survey });
};

// PATCH /api/surveys/:id
const updateSurvey = async (req, res) => {
  const survey = await Survey.findById(req.params.id);

  if (!survey) {
    const err = new Error('Survey not found.');
    err.statusCode = 404;
    throw err;
  }

  assertOwner(survey, req.user._id);

  // ─── Explicit allowlist — never accept ownerId, createdAt, publishedAt etc. ──
  const {
    title,
    description,
    objective,
    estimatedTime,
    slug: rawSlug,
    questions,
    settings,
  } = req.body;

  // Handle slug update
  if (rawSlug !== undefined && rawSlug !== survey.slug) {
    survey.slug = await validateCustomSlug(rawSlug, survey._id);
  }

  if (title !== undefined) {
    if (typeof title !== 'string' || !title.trim()) {
      throw Object.assign(new Error('Title is required.'), { statusCode: 400 });
    }
    if (title.trim().length > LIMITS.TITLE) {
      throw Object.assign(new Error(`Title cannot exceed ${LIMITS.TITLE} characters.`), { statusCode: 400 });
    }
    survey.title = title.trim();
  }

  if (description !== undefined) {
    if (typeof description === 'string' && description.length > LIMITS.DESCRIPTION) {
      throw Object.assign(new Error(`Description cannot exceed ${LIMITS.DESCRIPTION} characters.`), { statusCode: 400 });
    }
    survey.description = typeof description === 'string' ? description.trim() : '';
  }

  if (objective !== undefined) {
    if (typeof objective === 'string' && objective.length > LIMITS.OBJECTIVE) {
      throw Object.assign(new Error(`Objective cannot exceed ${LIMITS.OBJECTIVE} characters.`), { statusCode: 400 });
    }
    survey.objective = typeof objective === 'string' ? objective.trim() : '';
  }

  if (estimatedTime !== undefined) {
    if (typeof estimatedTime !== 'number' || estimatedTime < 0) {
      throw Object.assign(new Error('estimatedTime must be a positive number.'), { statusCode: 400 });
    }
    survey.estimatedTime = estimatedTime;
  }

  // Settings: only accept known fields
  if (settings !== undefined && typeof settings === 'object') {
    const ALLOWED_RESPONSE_COLLECTION = ['anonymous', 'identify'];
    const ALLOWED_RESPONSE_LIMITS = ['unlimited', 'per_email', 'per_browser'];
    const ALLOWED_FIELD_MODES = ['required', 'optional', 'off'];

    const currentSettings = survey.settings?.toObject
      ? survey.settings.toObject()
      : (survey.settings || {});

    const newSettings = { ...currentSettings };

    if (settings.responseCollection !== undefined) {
      if (!ALLOWED_RESPONSE_COLLECTION.includes(settings.responseCollection)) {
        throw Object.assign(new Error('Invalid responseCollection value.'), { statusCode: 400 });
      }
      newSettings.responseCollection = settings.responseCollection;
      // Enforce: anonymous cannot use per_email
      if (newSettings.responseCollection === 'anonymous' && newSettings.responseLimit === 'per_email') {
        newSettings.responseLimit = 'unlimited';
      }
    }

    if (settings.responseLimit !== undefined) {
      if (!ALLOWED_RESPONSE_LIMITS.includes(settings.responseLimit)) {
        throw Object.assign(new Error('Invalid responseLimit value.'), { statusCode: 400 });
      }
      if (settings.responseLimit === 'per_email' && newSettings.responseCollection !== 'identify') {
        throw Object.assign(new Error('per_email limit requires identify mode.'), { statusCode: 400 });
      }
      newSettings.responseLimit = settings.responseLimit;
    }

    if (settings.identifyRequirements !== undefined && typeof settings.identifyRequirements === 'object') {
      const reqs = settings.identifyRequirements;
      const newReqs = { ...(newSettings.identifyRequirements || {}) };
      for (const field of ['name', 'email', 'mobile']) {
        if (reqs[field] !== undefined) {
          if (!ALLOWED_FIELD_MODES.includes(reqs[field])) {
            throw Object.assign(new Error(`Invalid value for identifyRequirements.${field}.`), { statusCode: 400 });
          }
          newReqs[field] = reqs[field];
        }
      }
      newSettings.identifyRequirements = newReqs;
    }

    survey.settings = newSettings;
    survey.markModified('settings');
  }

  // Full questions replacement — validate each question
  if (questions !== undefined) {
    if (!Array.isArray(questions)) {
      throw Object.assign(new Error('Questions must be an array.'), { statusCode: 400 });
    }
    if (questions.length > LIMITS.MAX_QUESTIONS) {
      throw Object.assign(new Error(`Cannot exceed ${LIMITS.MAX_QUESTIONS} questions.`), { statusCode: 400 });
    }

    questions.forEach((q, idx) => validateQuestion(q, idx));

    survey.questions = questions.map((q, idx) => ({
      // Only pick allowed question fields — never let client set internal fields
      _id: q._id || uuidv4(),
      order: idx,
      text: q.text.trim(),
      description: typeof q.description === 'string' ? q.description.trim() : '',
      type: q.type,
      required: Boolean(q.required),
      options: Array.isArray(q.options)
        ? q.options.map((o) => ({ id: o.id || uuidv4(), label: String(o.label).trim() }))
        : [],
      ratingScale: typeof q.ratingScale === 'number' ? q.ratingScale : 5,
      maxLength: typeof q.maxLength === 'number' ? Math.min(q.maxLength, 2000) : 500,
      logic: Array.isArray(q.logic) ? q.logic : [],
    }));
  }

  await survey.save();
  res.json({ success: true, survey });
};

// DELETE /api/surveys/:id
const deleteSurvey = async (req, res) => {
  const survey = await Survey.findById(req.params.id);

  if (!survey) {
    const err = new Error('Survey not found.');
    err.statusCode = 404;
    throw err;
  }

  assertOwner(survey, req.user._id);

  await survey.deleteOne();
  res.json({ success: true, message: 'Survey deleted.' });
};

// POST /api/surveys/:id/publish
const publishSurvey = async (req, res) => {
  const survey = await Survey.findById(req.params.id);

  if (!survey) {
    const err = new Error('Survey not found.');
    err.statusCode = 404;
    throw err;
  }

  assertOwner(survey, req.user._id);

  if (survey.status === 'published') {
    return res.json({ success: true, survey, message: 'Survey is already published.' });
  }

  const errors = [];

  if (!survey.title?.trim()) errors.push('Survey title is required.');
  if (!survey.questions || survey.questions.length === 0) errors.push('At least one question is required.');

  survey.questions.forEach((q, i) => {
    const n = i + 1;
    if (!q.text?.trim()) errors.push(`Question ${n} has no text.`);
    if (
      ['single_choice', 'multiple_choice', 'price'].includes(q.type) &&
      (!q.options || q.options.length < 2)
    ) {
      errors.push(`Question ${n} needs at least 2 options.`);
    }
    if (q.logic?.length) {
      q.logic.forEach((rule) => {
        if (rule.action !== 'end' && !rule.targetQuestionId) {
          errors.push(`Question ${n} has a logic rule missing a target.`);
        }
        if (rule.targetQuestionId) {
          const targetExists = survey.questions.some(
            (sq) => sq._id.toString() === rule.targetQuestionId
          );
          if (!targetExists) {
            errors.push(`Question ${n} has a logic rule pointing to a non-existent question.`);
          }
        }
      });
    }
  });

  if (errors.length > 0) {
    const err = new Error(errors.join(' | '));
    err.statusCode = 422;
    err.validationErrors = errors;
    throw err;
  }

  survey.status = 'published';
  survey.publishedAt = new Date();
  await survey.save();

  res.json({ success: true, survey });
};

// POST /api/surveys/:id/close
const closeSurvey = async (req, res) => {
  const survey = await Survey.findById(req.params.id);

  if (!survey) {
    const err = new Error('Survey not found.');
    err.statusCode = 404;
    throw err;
  }

  assertOwner(survey, req.user._id);

  survey.status = 'closed';
  await survey.save();

  res.json({ success: true, survey });
};

module.exports = {
  getSurveys,
  createSurvey,
  getSurvey,
  updateSurvey,
  deleteSurvey,
  publishSurvey,
  closeSurvey,
};
