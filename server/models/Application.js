const mongoose = require("mongoose");

const STATUSES = ["applied", "under_review", "shortlisted", "interview", "rejected", "hired"];

const applicationSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
    coverLetter: { type: String, trim: true, maxlength: 1500 },
    resumeFilename: String, // name of the resume the student had when applying
    status: { type: String, enum: STATUSES, default: "applied" },
    statusHistory: [
      {
        _id: false,
        status: { type: String, enum: STATUSES },
        note: { type: String, trim: true },
        changedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

// A student can apply to a job only once
applicationSchema.index({ student: 1, job: 1 }, { unique: true });
// Used by recruiters later: all applications for a job, filtered by status
applicationSchema.index({ job: 1, status: 1 });

applicationSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model("Application", applicationSchema);