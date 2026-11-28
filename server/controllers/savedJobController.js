const mongoose = require("mongoose");
const SavedJob = require("../models/SavedJob");
const Job = require("../models/Job");

const JOB_FIELDS =
  "title company location type workMode skills experience durationMonths salaryMin salaryMax salaryPeriod deadline isActive";

// POST /api/student/saved/:jobId
exports.saveJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    if (!mongoose.isValidObjectId(jobId)) return res.status(400).json({ message: "Invalid job id" });

    const job = await Job.findById(jobId).select("isActive");
    if (!job || !job.isActive) return res.status(404).json({ message: "Job not found" });

    await SavedJob.create({ student: req.user._id, job: jobId });
    res.status(201).json({ message: "Job saved" });
  } catch (err) {
    if (err.code === 11000) return res.json({ message: "Job was already saved" });
    res.status(500).json({ message: "Could not save job", error: err.message });
  }
};

// DELETE /api/student/saved/:jobId
exports.unsaveJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    if (!mongoose.isValidObjectId(jobId)) return res.status(400).json({ message: "Invalid job id" });

    await SavedJob.deleteOne({ student: req.user._id, job: jobId });
    res.json({ message: "Job removed from saved jobs" });
  } catch (err) {
    res.status(500).json({ message: "Could not remove saved job", error: err.message });
  }
};

// GET /api/student/saved
exports.listSavedJobs = async (req, res) => {
  try {
    const saved = await SavedJob.find({ student: req.user._id })
      .sort({ createdAt: -1 })
      .populate("job", JOB_FIELDS)
      .lean();

    // Skip jobs that were deleted or deactivated after being saved
    const jobs = saved
      .filter((s) => s.job && s.job.isActive)
      .map((s) => ({ ...s.job, savedAt: s.createdAt }));

    res.json({ jobs, total: jobs.length });
  } catch (err) {
    res.status(500).json({ message: "Could not load saved jobs", error: err.message });
  }
};