const mongoose = require("mongoose");

const educationSchema = new mongoose.Schema({
  institution: { type: String, required: true, trim: true },
  degree: { type: String, required: true, trim: true },
  fieldOfStudy: { type: String, trim: true },
  startYear: Number,
  endYear: Number,
  grade: { type: String, trim: true },
});

const studentProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    phone: { type: String, trim: true },
    location: { type: String, trim: true },
    headline: { type: String, trim: true, maxlength: 120 },
    about: { type: String, trim: true, maxlength: 1000 },
    linkedin: { type: String, trim: true },
    github: { type: String, trim: true },
    portfolio: { type: String, trim: true },
    skills: [{ type: String, trim: true, lowercase: true }],
    education: [educationSchema],
    preferences: {
      jobTypes: [{ type: String, enum: ["internship", "full-time", "part-time", "remote"] }],
      preferredLocations: [{ type: String, trim: true }],
    },
    resume: {
      filename: String,
      path: String,
      size: Number,
      mimetype: String,
      // Extracted plain text, used by the AI analyzer. Hidden unless asked for with .select("+resume.text")
      text: { type: String, select: false },
      uploadedAt: Date,
    },
        extractedSkills: [{ type: String, trim: true, lowercase: true }],
        analysis: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

// Simple profile completion score (0-100)
studentProfileSchema.methods.calculateCompletion = function () {
  let score = 0;
  if (this.phone) score += 10;
  if (this.location) score += 10;
  if (this.headline) score += 10;
  if (this.about) score += 10;
  if (this.skills && this.skills.length > 0) score += 20;
  if (this.education && this.education.length > 0) score += 20;
  if (this.resume && this.resume.path) score += 20;
  this.profileCompletion = score;
  return score;
};

studentProfileSchema.pre("save", function (next) {
  this.calculateCompletion();
  next();
});

module.exports = mongoose.model("StudentProfile", studentProfileSchema);
