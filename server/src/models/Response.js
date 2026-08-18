const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    value: { type: mongoose.Schema.Types.Mixed, required: true },
    // value can be:
    //   string           — short_text, single_choice, yes_no
    //   string[]         — multiple_choice
    //   number           — rating, price
  },
  { _id: false }
);

const responseSchema = new mongoose.Schema(
  {
    surveyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Survey',
      required: true,
      index: true,
    },
    // Anonymous identifier for resume / dedup (stored in localStorage)
    sessionId: {
      type: String,
      required: true,
      index: true,
    },
    // Optional respondent details, collected if survey settings require it
    respondent: {
      name: { type: String, trim: true },
      email: { type: String, trim: true, lowercase: true, index: true },
      mobile: { type: String, trim: true },
    },
    answers: [answerSchema],
    status: {
      type: String,
      enum: ['partial', 'complete'],
      default: 'partial',
    },
    startedAt: { type: Date, default: Date.now },
    submittedAt: { type: Date, default: null },
    durationSeconds: { type: Number, default: null },
  },
  { timestamps: true }
);

// Compound index to detect duplicate complete submissions per session
responseSchema.index({ surveyId: 1, sessionId: 1 });

module.exports = mongoose.model('Response', responseSchema);
