const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getSurveys,
  createSurvey,
  getSurvey,
  updateSurvey,
  deleteSurvey,
  publishSurvey,
  closeSurvey,
} = require('../controllers/survey.controller');

router.use(protect); // All survey routes require auth

router.route('/').get(getSurveys).post(createSurvey);

router
  .route('/:id')
  .get(getSurvey)
  .patch(updateSurvey)
  .delete(deleteSurvey);

router.post('/:id/publish', publishSurvey);
router.post('/:id/close', closeSurvey);

module.exports = router;
