const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { getPublicSurvey } = require('../controllers/public.controller');
const { submitResponse, verifyRespondent } = require('../controllers/response.controller');

// ─── Slug format guard — prevents NoSQL injection via slug param ─────────────
// Only alphanumeric + hyphens allowed in slugs
const validateSlug = (req, res, next) => {
  const { slug } = req.params;
  if (!slug || !/^[a-z0-9-]{1,120}$/.test(slug)) {
    return res.status(400).json({ success: false, message: 'Invalid survey link.' });
  }
  next();
};

// Rate limit: survey fetches — 60/min per IP
const surveyFetchLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please slow down.' },
});

// Rate limit: pre-check — 10/min per IP
const verifyRespondentLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many verification attempts. Please wait a moment.' },
});

// Rate limit: response submissions — 20/min per IP
const responseSubmitLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many submissions. Please wait a moment and try again.',
  },
  keyGenerator: (req) => req.ip,
});

router.get('/surveys/:slug', surveyFetchLimit, validateSlug, getPublicSurvey);
router.post('/surveys/:slug/verify-respondent', verifyRespondentLimit, validateSlug, verifyRespondent);
router.post('/surveys/:slug/responses', responseSubmitLimit, validateSlug, submitResponse);

module.exports = router;
