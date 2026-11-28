const mongoose = require("mongoose");
const Job = require("../models/Job");
const SavedJob = require("../models/SavedJob");
const Application = require("../models/Application");

// For a logged-in user, marks each job with isSaved and applicationStatus (null if not applied)
const attachUserFlags = async (user, jobs) => {
  if (!user || jobs.length === 0) return jobs;

  const ids = jobs.map((j) => j._id);
  const [saved, applied] = await Promise.all([
    SavedJob.find({ student: user._id, job: { $in: ids } }).select("job").lean(),
    Application.find({ student: user._id, job: { $in: ids } }).select("job status").lean(),
  ]);

  const savedSet = new Set(saved.map((s) => String(s.job)));
  const statusByJob = new Map(applied.map((a) => [String(a.job), a.status]));

  return jobs.map((j) => ({
    ...j,
    isSaved: savedSet.has(String(j._id)),
    applicationStatus: statusByJob.get(String(j._id)) || null,
  }));
};

const JOB_TYPES = ["internship", "full-time", "part-time"];
const WORK_MODES = ["onsite", "remote", "hybrid"];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const toList = (value) =>
  String(value || "")
    .split(",")
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);

// GET /api/jobs
// Query: q, location, type, workMode, skills, sort (newest|deadline), page, limit
// type, workMode and skills accept comma-separated values, e.g. ?type=internship,part-time
exports.searchJobs = async (req, res) => {
  try {
    const { q, location, sort = "newest" } = req.query;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);

    // Only active jobs whose deadline has not passed
    const and = [{ isActive: true }, { $or: [{ deadline: null }, { deadline: { $gte: new Date() } }] }];

    if (q && q.trim()) {
      const rx = new RegExp(escapeRegex(q.trim().slice(0, 60)), "i");
      and.push({ $or: [{ title: rx }, { company: rx }, { skills: rx }, { description: rx }] });
    }

    if (location && location.trim()) {
      and.push({ location: new RegExp(escapeRegex(location.trim().slice(0, 60)), "i") });
    }

    const types = toList(req.query.type).filter((t) => JOB_TYPES.includes(t));
    if (types.length) and.push({ type: { $in: types } });

    const modes = toList(req.query.workMode).filter((m) => WORK_MODES.includes(m));
    if (modes.length) and.push({ workMode: { $in: modes } });

    const skills = toList(req.query.skills);
    if (skills.length) and.push({ skills: { $in: skills } });

    const filter = { $and: and };
    const sortBy = sort === "deadline" ? { deadline: 1 } : { createdAt: -1 };

    const [jobs, total] = await Promise.all([
      Job.find(filter)
        .select("-description -responsibilities -requirements -isSeed -__v")
        .sort(sortBy)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Job.countDocuments(filter),
    ]);

    const jobsWithFlags = await attachUserFlags(req.user, jobs);
    res.json({ jobs: jobsWithFlags, total, page, pages: Math.ceil(total / limit) || 1 });
  } catch (err) {
    res.status(500).json({ message: "Could not search jobs", error: err.message });
  }
};

// GET /api/jobs/:id
exports.getJob = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid job id" });
    }
    const job = await Job.findById(req.params.id).select("-isSeed -__v").lean();
    if (!job || !job.isActive) return res.status(404).json({ message: "Job not found" });

    const [jobWithFlags] = await attachUserFlags(req.user, [job]);
    res.json({ job: jobWithFlags });
  } catch (err) {
    res.status(500).json({ message: "Could not load job", error: err.message });
  }
};

// GET /api/jobs/meta/filters   (values for the filter dropdowns on Find Jobs)
exports.getFilterOptions = async (req, res) => {
  try {
    const active = { isActive: true };
    const [locations, topSkills] = await Promise.all([
      Job.distinct("location", active),
      Job.aggregate([
        { $match: active },
        { $unwind: "$skills" },
        { $group: { _id: "$skills", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 30 },
      ]),
    ]);

    res.json({
      types: JOB_TYPES,
      workModes: WORK_MODES,
      locations: locations.sort(),
      skills: topSkills.map((s) => s._id),
    });
  } catch (err) {
    res.status(500).json({ message: "Could not load filter options", error: err.message });
  }
};