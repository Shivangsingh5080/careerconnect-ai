const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    company: { type: String, required: true, trim: true, maxlength: 100 },
    location: { type: String, required: true, trim: true },
    type: { type: String, enum: ["internship", "full-time", "part-time"], required: true },
    workMode: { type: String, enum: ["onsite", "remote", "hybrid"], default: "onsite" },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    responsibilities: [{ type: String, trim: true }],
    requirements: [{ type: String, trim: true }],
    skills: [{ type: String, trim: true, lowercase: true }],
    experience: { type: String, default: "Fresher", trim: true },
    salaryMin: Number,
    salaryMax: Number,
    salaryPeriod: { type: String, enum: ["month", "year"], default: "month" }, // INR
    durationMonths: Number, // for internships
    openings: { type: Number, default: 1 },
    deadline: Date,
    isActive: { type: Boolean, default: true },
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // recruiter (added in a later step)
    isSeed: { type: Boolean, default: false }, // sample data created by the seed script
  },
  { timestamps: true }
);

jobSchema.index({ createdAt: -1 });
jobSchema.index({ type: 1, workMode: 1 });
jobSchema.index({ skills: 1 });

module.exports = mongoose.model("Job", jobSchema);