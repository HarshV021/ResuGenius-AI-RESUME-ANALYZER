import mongoose from "mongoose";

const resumeSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  originalFileName: {
    type: String,
    required: true
  },
  parsedData: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  atsScore: {
    type: Number,
    default: 0
  },
  jobMatches: [{
    jobDescription: String,
    matchScore: Number,
    missingSkills: [String],
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  coverLetters: [{
    jobDescription: String,
    content: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true
});

const Resume = mongoose.model("Resume", resumeSchema);

export default Resume;
