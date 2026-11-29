const mongoose = require("mongoose");
const Application = require("../models/Application");
const Job = require("../models/Job");
const SavedJob = require("../models/SavedJob");
const { cleanJobInput, jobState, salaryError } = require("../utils/jobInput");
const { getOrCreateCompany } = require("./recruiterController");

const notFound = (res) => res.status(404).json({ message: "Job not found" });

// A recruiter can only see and change their own jobs
const findOwnJob = async (req) => {
  if (!mongoose.isValidObjectId(req.params.id)) return null;
  return Job.findOne({ _id: req.params.id, postedBy: req.user._id });
};

const countsByStatus = async (jobIds) => {
  const rows = await Application.aggregate([
    { $match: { job: { $in: jobIds } } },
    { $group: { _id: { job: "$job", status: "$status" }, n: { $sum: 1 } } },
  ]);
  const map = new Map(); // jobId -> { total, new }
  rows.forEach((r) => {
    const key = String(r._id.job);
    const entry = map.get(key) || { total: 0, new: 0 };
    entry.total += r.n;
    if (r._id.status === "applied") entry.new += r.n;
    map.set(key, entry);
  });
  return map;
};

const present = (job, counts) => {
  const c = (counts && counts.get(String(job._id))) || { total: 0, new: 0 };
  const obj = job.toObject ? job.toObject() : job;
  return { ...obj, state: jobState(obj), applicants: c.total, newApplicants: c.new };
};

// POST /api/recruiter/jobs
exports.createJob = async (req, res) => {
  const { data, error } = cleanJobInput(req.body);
  if (error) return res.status(400).json({ message: error });
  if (data.deadline && data.deadline < new Date()) {
    return res.status(400).json({ message: "The deadline must be in the future" });
  }

  try {
    const company = await getOrCreateCompany(req.user);
    const job = await Job.create({ ...data, company: company.companyName, postedBy: req.user._id });
    res.status(201).json({ message: "Job posted", job: present(job) });
  } catch (err) {
    if (err.name === "ValidationError") return res.status(400).json({ message: err.message });
    res.status(500).json({ message: "Could not post the job", error: err.message });
  }
};

// GET /api/recruiter/jobs?state=open|closed|expired
exports.listJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ postedBy: req.user._id }).sort({ createdAt: -1 });
    const counts = await countsByStatus(jobs.map((j) => j._id));
    let list = jobs.map((j) => present(j, counts));

    const summary = { all: list.length, open: 0, closed: 0, expired: 0 };
    list.forEach((j) => (summary[j.state] += 1));

    const { state } = req.query;
    if (["open", "closed", "expired"].includes(state)) list = list.filter((j) => j.state === state);

    res.json({ jobs: list, summary });
  } catch (err) {
    res.status(500).json({ message: "Could not load your jobs", error: err.message });
  }
};

// GET /api/recruiter/jobs/:id
exports.getJob = async (req, res) => {
  try {
    const job = await findOwnJob(req);
    if (!job) return notFound(res);
    const counts = await countsByStatus([job._id]);
    res.json({ job: present(job, counts) });
  } catch (err) {
    res.status(500).json({ message: "Could not load the job", error: err.message });
  }
};

// PUT /api/recruiter/jobs/:id   (send only the fields that change)
exports.updateJob = async (req, res) => {
  const { data, error } = cleanJobInput(req.body, { partial: true });
  if (error) return res.status(400).json({ message: error });

  try {
    const job = await findOwnJob(req);
    if (!job) return notFound(res);

    const deadlineChanged = data.deadline !== undefined && String(data.deadline) !== String(job.deadline);
    if (deadlineChanged && data.deadline && data.deadline < new Date()) {
      return res.status(400).json({ message: "The deadline must be in the future" });
    }

    Object.assign(job, data);
    const pay = salaryError(job.salaryMin, job.salaryMax); // checks the saved value too when only one was sent
    if (pay) return res.status(400).json({ message: pay });

    await job.save();
    res.json({ message: "Job updated", job: present(job) });
  } catch (err) {
    if (err.name === "ValidationError") return res.status(400).json({ message: err.message });
    res.status(500).json({ message: "Could not update the job", error: err.message });
  }
};

// PUT /api/recruiter/jobs/:id/status   body: { isActive: true | false }   (close or reopen)
exports.setJobStatus = async (req, res) => {
  if (typeof req.body.isActive !== "boolean") {
    return res.status(400).json({ message: "isActive must be true or false" });
  }

  try {
    const job = await findOwnJob(req);
    if (!job) return notFound(res);

    if (req.body.isActive && job.deadline && job.deadline < new Date()) {
      return res.status(400).json({ message: "The deadline has passed. Set a new deadline before reopening this job." });
    }

    job.isActive = req.body.isActive;
    await job.save();
    res.json({ message: job.isActive ? "Job reopened" : "Job closed", job: present(job) });
  } catch (err) {
    res.status(500).json({ message: "Could not change the job status", error: err.message });
  }
};

// DELETE /api/recruiter/jobs/:id   (only when nobody has applied; otherwise close it)
exports.deleteJob = async (req, res) => {
  try {
    const job = await findOwnJob(req);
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