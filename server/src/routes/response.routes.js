const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Survey = require('../models/Survey');
const {
  getResponses,
  getResponse,
  getAnalytics,
  exportCSV,
} = require('../controllers/response.controller');

// Ownership guard middleware for response routes
const assertSurveyOwner = async (req, res, next) => {
  const survey = await Survey.findById(req.params.id).select('ownerId');
  if (!survey) {
    const err = new Error('Survey not found.');
    err.statusCode = 404;
    return next(err);
  }
  if (!survey.ownerId.equals(req.user._id)) {
    const err = new Error('You do not have permission to access this survey.');
    err.statusCode = 403;
    return next(err);
  }
  next();
};

router.use(protect);
router.use('/:id/responses', assertSurveyOwner);
router.use('/:id/analytics', assertSurveyOwner);
router.use('/:id/export', assertSurveyOwner);

router.get('/:id/responses', getResponses);
router.get('/:id/responses/:responseId', getResponse);
router.get('/:id/analytics', getAnalytics);
router.get('/:id/export', exportCSV);

module.exports = router;
