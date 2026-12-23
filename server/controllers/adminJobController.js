const mongoose = require("mongoose");
const Application = require("../models/Application");
const Job = require("../models/Job");
const SavedJob = require("../models/SavedJob");
const User = require("../models/User");
const { jobState } = require("../utils/jobInput");
const { cleanSearch, escapeRegex, fitPage, pageParams } = require("../utils/paging");
const { jobFilters } = require("./adminController");

const notFound = (res) => res.status(404).json({ message: "Job not found" });

// GET /api/admin/jobs?search=&state=open|closed|expired&recruiter=<userId>&page=&limit=
exports.listJobs = async (req, res) => {
  try {
    const f = jobFilters();
    const filter = {};
    if (f[req.query.state]) Object.assign(filter, f[req.query.state]);

    if (req.query.recruiter) {
      if (!mongoose.isValidObjectId(req.query.recruiter)) {
        return res.json({ jobs: [], total: 0, page: 1, pages: 1, summary: { all: 0, open: 0, closed: 0, expired: 0 } });
      }
      filter.postedBy = req.query.recruiter;
    }

    const search = cleanSearch(req.query.search);
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      // "open" already uses $or, so the search goes in $and to avoid overwriting it
      filter.$and = [{ $or: [{ title: rx }, { company: rx }, { location: rx }] }];
    }

    const { limit, page: wanted } = pageParams(req.query);
    const [total, all, open, closed, expired] = await Promise.all([
      Job.countDocuments(filter),
      Job.countDocuments({}),
      Job.countDocuments(f.open),
      Job.countDocuments(f.closed),
      Job.countDocuments(f.expired),
    ]);
    const { page, pages, skip } = fitPage(wanted, limit, total);

    const jobs = await Job.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean();
    const jobIds = jobs.map((j) => j._id);
    const posterIds = jobs.map((j) => j.postedBy).filter(Boolean);

    const [counts, posters] = await Promise.all([
      Application.aggregate([{ $match: { job: { $in: jobIds } } }, { $group: { _id: "$job", n: { $sum: 1 } } }]),
      User.find({ _id: { $in: posterIds } }).select("name email isActive").lean(),
    ]);
    const countOf = new Map(counts.map((c) => [String(c._id), c.n]));
    const posterOf = new Map(posters.map((p) => [String(p._id), p]));

    res.json({
      jobs: jobs.map((j) => {
        const poster = j.postedBy ? posterOf.get(String(j.postedBy)) : null;
        return {
          _id: j._id,
          title: j.title,
          company: j.company,
          location: j.location,
          type: j.type,
          workMode: j.workMode,
          deadline: j.deadline || null,
          createdAt: j.createdAt,
          isActive: j.isActive,
          state: jobState(j),
          applicants: countOf.get(String(j._id)) || 0,
          // Jobs with no recruiter are the sample listings from the seed script
          postedBy: poster ? { _id: poster._id, name: poster.name, email: poster.email, isActive: poster.isActive } : null,
          sample: !j.postedBy,
        };
      }),
      total,
      page,
      pages,
      summary: { all, open, closed, expired },
    });
  } catch (err) {
    res.status(500).json({ message: "Could not load jobs", error: err.message });
  }
};

// PUT /api/admin/jobs/:id/status   body: { isActive: true | false }
exports.setJobStatus = async (req, res) => {
  if (typeof req.body.isActive !== "boolean") {
    return res.status(400).json({ message: "isActive must be true or false" });
  }
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const job = await Job.findById(req.params.id);
    if (!job) return notFound(res);

    if (req.body.isActive && job.deadline && job.deadline < new Date()) {
      return res.status(400).json({ message: "The deadline has passed. The recruiter has to set a new deadline before this job can reopen." });
    }

    job.isActive = req.body.isActive;
    await job.save();
    res.json({ message: job.isActive ? "Job reopened" : "Job closed", job: { _id: job._id, isActive: job.isActive, state: jobState(job) } });
  } catch (err) {
    res.status(500).json({ message: "Could not change the job", error: err.message });
  }
};

// DELETE /api/admin/jobs/:id   (only when nobody applied; otherwise close it)
exports.deleteJob = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const job = await Job.findById(req.params.id);
    if (!job) return notFound(res);

    if (await Application.exists({ job: job._id })) {
      return res.status(409).json({ message: "This job has applications, so it cannot be deleted. Close it instead." });
    }

    await SavedJob.deleteMany({ job: job._id });
    await job.deleteOne();
    res.json({ message: "Job deleted" });
  } catch (err) {
    res.status(500).json({ message: "Could not delete the job", error: err.message });
  }
};