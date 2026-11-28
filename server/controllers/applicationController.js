const mongoose = require("mongoose");
const Application = require("../models/Application");
const Job = require("../models/Job");
const StudentProfile = require("../models/StudentProfile");

const JOB_FIELDS = "title company location type workMode salaryMin salaryMax salaryPeriod deadline isActive";

// POST /api/student/applications   body: { jobId, coverLetter? }
exports.applyToJob = async (req, res) => {
  try {
    const { jobId, coverLetter } = req.body;
    if (!mongoose.isValidObjectId(jobId)) {
      return res.status(400).json({ message: "A valid jobId is required" });
    }

    const job = await Job.findById(jobId);
    if (!job || !job.isActive) return res.status(404).json({ message: "Job not found" });
    if (job.deadline && job.deadline < new Date()) {
      return res.status(400).json({ message: "The deadline for this job has passed" });
    }

    // Resume check: students must upload a resume before applying
    const profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile || !profile.resume || !profile.resume.path) {
      return res.status(400).json({ message: "Please upload your resume before applying" });
    }

    const application = await Application.create({
      student: req.user._id,
      job: job._id,
      coverLetter,
      resumeFilename: profile.resume.filename,
      statusHistory: [{ status: "applied" }],
    });

    res.status(201).json({ message: "Application submitted", application });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "You have already applied to this job" });
    }
    if (err.name === "ValidationError") {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: "Could not submit application", error: err.message });
  }
};

// GET /api/student/applications?status=shortlisted
exports.listMyApplications = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = { student: req.user._id };
    if (status && Application.STATUSES.includes(status)) filter.status = status;

    const [applications, grouped] = await Promise.all([
      Application.find(filter)
        .sort({ createdAt: -1 })
        .populate("job", JOB_FIELDS)
        .select("-statusHistory -__v")
        .lean(),
      Application.aggregate([
        { $match: { student: req.user._id } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
    ]);

    const counts = {};
    grouped.forEach((g) => (counts[g._id] = g.count));

    res.json({ applications, counts, total: applications.length });
  } catch (err) {
    res.status(500).json({ message: "Could not load applications", error: err.message });
  }
};

// GET /api/student/applications/:id   (includes status history for the tracker)
exports.getApplication = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid application id" });
    }
    const application = await Application.findOne({ _id: req.params.id, student: req.user._id })
      .populate("job")
      .select("-__v")
      .lean();
    if (!application) return res.status(404).json({ message: "Application not found" });

    res.json({ application });
  } catch (err) {
    res.status(500).json({ message: "Could not load application", error: err.message });
  }
};

// DELETE /api/student/applications/:id   (withdraw, only before it is reviewed)
exports.withdrawApplication = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid application id" });
    }
    const application = await Application.findOne({ _id: req.params.id, student: req.user._id });
    if (!application) return res.status(404).json({ message: "Application not found" });

    if (application.status !== "applied") {
      return res.status(400).json({ message: "Only applications that have not been reviewed yet can be withdrawn" });
    }

    await application.deleteOne();
    res.json({ message: "Application withdrawn" });
  } catch (err) {
    res.status(500).json({ message: "Could not withdraw application", error: err.message });
  }
};

// PUT /api/student/applications/:id/dev-status   body: { status, note? }
// TEMPORARY, for testing the tracker before recruiters exist. Disabled when NODE_ENV=production.
exports.devUpdateStatus = async (req, res) => {
  try {
    const { status, note } = req.body;
    if (!Application.STATUSES.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${Application.STATUSES.join(", ")}` });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid application id" });
    }

    const application = await Application.findOne({ _id: req.params.id, student: req.user._id });
    if (!application) return res.status(404).json({ message: "Application not found" });

    application.status = status;
    application.statusHistory.push({ status, note });
    await application.save();

    res.json({ message: "Status updated (test route)", application });
  } catch (err) {
    res.status(500).json({ message: "Could not update status", error: err.message });
  }
};