const slugifyLib = require('slugify');
const { v4: uuidv4 } = require('uuid');
const Survey = require('../models/Survey');

/**
 * Generate a URL-safe slug from a string.
 * e.g. "My Survey Title" → "my-survey-title"
 */
const toSlug = (text) =>
  slugifyLib(text, {
    lower: true,
    strict: true,    // strip special chars
    trim: true,
  });

/**
 * Generate a unique slug from survey title.
 * Format: <title-slug>-<4-char-random-suffix>
 * Retries up to 5 times on collision.
 */
const generateUniqueSlug = async (title) => {
  const base = toSlug(title);

  for (let attempt = 0; attempt < 5; attempt++) {
    // 4-char alphanumeric suffix from uuid
    const suffix = uuidv4().replace(/-/g, '').slice(0, 4);
    const slug = `${base}-${suffix}`;
    const exists = await Survey.findOne({ slug });
    if (!exists) return slug;
  }

  throw new Error('Could not generate a unique slug. Please try again.');
};

/**
 * Validate that a custom slug is safe and available.
 * Returns the normalized slug or throws.
 */
const validateCustomSlug = async (rawSlug, excludeSurveyId = null) => {
  const slug = toSlug(rawSlug);

  if (!slug || slug.length < 3) {
    const err = new Error('Slug must be at least 3 characters long.');
    err.statusCode = 400;
    throw err;
  }

  if (slug.length > 100) {
    const err = new Error('Slug cannot exceed 100 characters.');
    err.statusCode = 400;
    throw err;
  }

  const query = { slug };
  if (excludeSurveyId) {
    query._id = { $ne: excludeSurveyId };
  }

  const exists = await Survey.findOne(query);
  if (exists) {
    const err = new Error('This URL is already taken. Please choose another.');
    err.statusCode = 409;
    throw err;
  }

  return slug;
};

module.exports = { toSlug, generateUniqueSlug, validateCustomSlug };
