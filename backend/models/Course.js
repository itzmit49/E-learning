import mongoose from 'mongoose';

const lessonSchema = new mongoose.Schema({
  title: String,
  explanations: String,
  keyTakeaways: [String],
  importantNotes: [String],
  realWorldExamples: [String],
  summary: String,
  completed: { type: Boolean, default: false }
});

const subtopicSchema = new mongoose.Schema({
  title: String,
  lessons: [lessonSchema]
});

const topicSchema = new mongoose.Schema({
  title: String,
  subtopics: [subtopicSchema]
});

const quizQuestionSchema = new mongoose.Schema({
  question: String,
  type: String, // 'multiple-choice', 'true-false', 'short-answer'
  options: [String],
  correctAnswer: String,
  explanation: String
});

const chapterSchema = new mongoose.Schema({
  title: String,
  topics: [topicSchema],
  quiz: [quizQuestionSchema]
});

const courseSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  description: String,
  estimatedLearningTime: String,
  lastAccessed: { type: Date, default: Date.now },
  timeSpentSeconds: { type: Number, default: 0 },
  quizScores: { type: Map, of: Number, default: {} },
  learningObjectives: [String],
  prerequisites: [String],
  difficultyLevel: String,
  tableOfContents: [String],
  chapters: [chapterSchema],
}, {
  timestamps: true,
});

const Course = mongoose.model('Course', courseSchema);

export default Course;
