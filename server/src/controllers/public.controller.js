const Survey = require('../models/Survey');

// Only expose fields the respondent UI actually needs.
// NEVER expose: ownerId, internal settings config, full identifyRequirements.
const stripPrivateFields = (survey) => ({
  _id: survey._id,
  title: survey.title,
  description: survey.description,
  estimatedTime: survey.estimatedTime,
  slug: survey.slug,
  status: survey.status,
  // Only expose the minimum settings the respondent UI needs
  settings: {
    responseCollection: survey.settings?.responseCollection || 'anonymous',
    responseLimit: survey.settings?.responseLimit || 'unlimited',
    // Strip identifyRequirements to only the field-level visibility flags
    identifyRequirements:
      survey.settings?.responseCollection === 'identify'
        ? {
            name: survey.settings?.identifyRequirements?.name || 'off',
            email: survey.settings?.identifyRequirements?.email || 'off',
            mobile: survey.settings?.identifyRequirements?.mobile || 'off',
          }
        : undefined,
  },
  questions: survey.questions.map((q) => ({
    _id: q._id,
    order: q.order,
    text: q.text,
    description: q.description,
    type: q.type,
    required: q.required,
    options: q.options,
    ratingScale: q.ratingScale,
    maxLength: q.maxLength,
    logic: q.logic, // kept — needed by client surveyEngine.js
  })),
});

// GET /api/public/surveys/:slug
// Slug format is already validated by the route-level middleware in public.routes.js
const getPublicSurvey = async (req, res) => {
  const survey = await Survey.findOne({ slug: req.params.slug })
    .select('title description estimatedTime slug status settings questions')
    .lean();

  if (!survey) {
    const err = new Error('This research does not exist or the link is invalid.');
    err.statusCode = 404;
    throw err;
  }

  if (survey.status === 'draft') {
    const err = new Error('This research is not yet published.');
    err.statusCode = 403;
    throw err;
  }

  if (survey.status === 'closed') {
    const err = new Error('This research is no longer accepting responses.');
    err.statusCode = 410;
    err.code = 'SURVEY_CLOSED';
    throw err;
  }

  // Cache the survey layout on the edge/client for 5 minutes to bypass DB load
  res.set('Cache-Control', 'public, max-age=300');
  res.json({ success: true, survey: stripPrivateFields(survey) });
};

module.exports = { getPublicSurvey };
