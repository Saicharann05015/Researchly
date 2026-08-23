const mongoose = require('mongoose');

// ------- Logic subdocument -------
const logicSchema = new mongoose.Schema(
  {
    condition: {
      questionId: { type: String, required: true },
      operator: {
        type: String,
        enum: ['equals', 'not_equals', 'contains', 'does_not_contain'],
        required: true,
      },
      value: { type: mongoose.Schema.Types.Mixed, required: true },
    },
    action: {
      type: String,
      enum: ['show', 'skip', 'end'],
      required: true,
    },
    targetQuestionId: { type: String }, // required unless action === 'end'
  },
  { _id: false }
);

// ------- Question subdocument -------
const questionSchema = new mongoose.Schema(
  {
    _id: { 
      type: String, 
      default: () => new mongoose.Types.ObjectId().toString() 
    },
    order: { type: Number, required: true },
    text: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    type: {
      type: String,
      required: true,
      enum: [
        'single_choice',
        'multiple_choice',
        'yes_no',
        'rating',
        'price',
        'short_text',
      ],
    },
    required: { type: Boolean, default: false },
    // For choice/rating/price questions
    options: [
      {
        _id: false,
        id: { type: String, required: true }, // stable client-side id
        label: { type: String, required: true, trim: true },
      },
    ],
    // Rating-specific
    ratingScale: { type: Number, default: 5 },
    // Short text specific
    maxLength: { type: Number, default: 500 },
    // Conditional logic rules for this question
    logic: [logicSchema],
  },
  { timestamps: true }
);

// ------- Survey document -------
const surveySchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Survey title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: { type: String, trim: true, default: '' },
    objective: { type: String, trim: true, default: '' },
    estimatedTime: { type: Number, default: 60 }, // seconds
    status: {
      type: String,
      enum: ['draft', 'published', 'closed'],
      default: 'draft',
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    settings: {
      responseCollection: {
        type: String,
        enum: ['anonymous', 'identify'],
        default: 'anonymous',
      },
      identifyRequirements: {
        name: { type: String, enum: ['required', 'optional', 'off'], default: 'required' },
        email: { type: String, enum: ['required', 'optional', 'off'], default: 'required' },
        mobile: { type: String, enum: ['required', 'optional', 'off'], default: 'optional' },
      },
      responseLimit: {
        type: String,
        enum: ['unlimited', 'per_email', 'per_browser'],
        default: 'unlimited',
      },
    },
    questions: [questionSchema],
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Ensure published surveys always have a slug
surveySchema.pre('save', function (next) {
  if (this.status === 'published' && !this.slug) {
    return next(new Error('A slug is required before publishing.'));
  }
  next();
});

module.exports = mongoose.model('Survey', surveySchema);
