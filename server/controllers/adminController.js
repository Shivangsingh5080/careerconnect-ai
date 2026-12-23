const mongoose = require("mongoose");
const Application = require("../models/Application");
const Job = require("../models/Job");
const RecruiterProfile = require("../models/RecruiterProfile");
const User = require("../models/User");
const { cleanSearch, escapeRegex, fitPage, pageParams } = require("../utils/paging");

const DAY = 24 * 60 * 60 * 1000;
const ROLES = ["student", "recruiter", "admin"];
const STATUSES = ["applied", "under_review", "shortlisted", "interview", "rejected", "hired"];

// The three job states, written as database filters (same rules as jobState in utils/jobInput.js)
const jobFilters = (now = new Date()) => ({
  open: { isActive: true, $or: [{ deadline: null }, { deadline: { $gte: now } }] },
  closed: { isActive: false },
  expired: { isActive: true, deadline: { $lt: now } },
});

const userRow = (u, profile) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  isActive: u.isActive,
  createdAt: u.createdAt,
  company: profile ? { name: profile.companyName, verified: Boolean(profile.verified) } : null,
});

// GET /api/admin/overview
exports.getOverview = async (req, res) => {
  try {
    const now = new Date();
    const f = jobFilters(now);
    const week = new Date(now - 7 * DAY);

    const [byRole, inactive, newThisWeek, jobTotal, jobOpen, jobClosed, jobExpired, byStatus, recentUsers, recentJobs] = await Promise.all([
      User.aggregate([{ $group: { _id: "$role", n: { $sum: 1 } } }]),
      User.countDocuments({ isActive: false }),
      User.aggregate([{ $match: { createdAt: { $gte: week } } }, { $group: { _id: "$role", n: { $sum: 1 } } }]),
      Job.countDocuments({}),
      Job.countDocuments(f.open),
      Job.countDocuments(f.closed),
      Job.countDocuments(f.expired),
      Application.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
      User.find({}).sort({ createdAt: -1 }).limit(5).select("name email role createdAt").lean(),
      Job.find({}).sort({ createdAt: -1 }).limit(5).select("title company createdAt").lean(),
    ]);

    const roles = Object.fromEntries(ROLES.map((r) => [r, 0]));
    byRole.forEach((r) => (roles[r._id] = r.n));
    const weekly = Object.fromEntries(ROLES.map((r) => [r, 0]));
    newThisWeek.forEach((r) => (weekly[r._id] = r.n));
    const stages = Object.fromEntries(STATUSES.map((s) => [s, 0]));
    byStatus.forEach((s) => (stages[s._id] = (stages[s._id] || 0) + s.n));

    res.json({
      users: { total: roles.student + roles.recruiter + roles.admin, ...roles, deactivated: inactive },
      newThisWeek: weekly,
      jobs: { total: jobTotal, open: jobOpen, closed: jobClosed, expired: jobExpired },
      applications: { total: Object.values(stages).reduce((a, b) => a + b, 0), byStatus: stages },
      recentUsers,
      recentJobs,
    });
  } catch (err) {
    res.status(500).json({ message: "Could not load the overview", error: err.message });
  }
};

// GET /api/admin/users?search=&role=&status=active|inactive&page=&limit=
exports.listUsers = async (req, res) => {
  try {
    const filter = {};
    if (ROLES.includes(req.query.role)) filter.role = req.query.role;
    if (req.query.status === "active") filter.isActive = true;
    if (req.query.status === "inactive") filter.isActive = false;

    const search = cleanSearch(req.query.search);
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      // A recruiter can also be found by company name
      const companies = await RecruiterProfile.find({ companyName: rx }).select("user").lean();
      filter.$or = [{ name: rx }, { email: rx }, { _id: { $in: companies.map((c) => c.user) } }];
    }

    const { limit, page: wanted } = pageParams(req.query);
    const total = await User.countDocuments(filter);
    const { page, pages, skip } = fitPage(wanted, limit, total);

    const users = await User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean();
    const profiles = await RecruiterProfile.find({ user: { $in: users.filter((u) => u.role === "recruiter").map((u) => u._id) } }).lean();
    const profileOf = new Map(profiles.map((p) => [String(p.user), p]));

    res.json({ users: users.map((u) => userRow(u, profileOf.get(String(u._id)))), total, page, pages });
  } catch (err) {
    res.status(500).json({ message: "Could not load users", error: err.message });
  }
};

// GET /api/admin/users/:id
exports.getUser = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "User not found" });
    const user = await User.findById(req.params.id).lean();
    if (!user) return res.status(404).json({ message: "User not found" });

    const out = { user: userRow(user, null) };

    if (user.role === "student") {
      const rows = await Application.aggregate([{ $match: { student: user._id } }, { $group: { _id: "$status", n: { $sum: 1 } } }]);
      const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
      rows.forEach((r) => (byStatus[r._id] = (byStatus[r._id] || 0) + r.n));
      out.applications = { total: Object.values(byStatus).reduce((a, b) => a + b, 0), byStatus };
    }

    if (user.role === "recruiter") {
      const profile = await RecruiterProfile.findOne({ user: user._id }).lean();
      out.user = userRow(user, profile);
      out.company = profile
        ? { name: profile.companyName, location: profile.location || "", website: profile.website || "", industry: profile.industry || "", verified: Boolean(profile.verified) }
        : null;

      const f = jobFilters();
      const mine = { postedBy: user._id };
      const [total, open, jobs] = await Promise.all([Job.countDocuments(mine), Job.countDocuments({ ...mine, ...f.open }), Job.find(mine).select("_id").lean()]);
      const applicants = await Application.countDocuments({ job: { $in: jobs.map((j) => j._id) } });
      out.jobs = { total, open };
      out.applicants = applicants;
    }

    res.json(out);
  } catch (err) {
    res.status(500).json({ message: "Could not load the user", error: err.message });
  }
};

// PUT /api/admin/users/:id/status   body: { isActive: true | false }
exports.setUserStatus = async (req, res) => {
  if (typeof req.body.isActive !== "boolean") {
    return res.status(400).json({ message: "isActive must be true or false" });
  }
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "User not found" });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.role === "admin") {
      return res.status(403).json({ message: "Admin accounts cannot be changed here" });
    }

    user.isActive = req.body.isActive;
    await user.save();

    // A switched-off recruiter should not keep jobs open. Switching back on does not reopen them.
    if (!user.isActive && user.role === "recruiter") {
      await Job.updateMany({ postedBy: user._id }, { isActive: false });
    }

    const profile = user.role === "recruiter" ? await RecruiterProfile.findOne({ user: user._id }).lean() : null;
    res.json({ message: user.isActive ? "Account activated" : "Account deactivated", user: userRow(user, profile) });
  } catch (err) {
    res.status(500).json({ message: "Could not change the account", error: err.message });
  }
};

// PUT /api/admin/users/:id/verified   body: { verified: true | false }   (recruiters only)
exports.setRecruiterVerified = async (req, res) => {
  if (typeof req.body.verified !== "boolean") {
    return res.status(400).json({ message: "verified must be true or false" });
  }
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Recruiter not found" });
    const user = await User.findById(req.params.id);
    if (!user || user.role !== "recruiter") return res.status(404).json({ message: "Recruiter not found" });

    const profile = await RecruiterProfile.findOne({ user: user._id });
    if (!profile) return res.status(404).json({ message: "This recruiter has no company profile yet" });

    profile.verified = req.body.verified;
    await profile.save();
    res.json({ message: profile.verified ? "Company verified" : "Verification removed", user: userRow(user, profile) });
  } catch (err) {
    res.status(500).json({ message: "Could not change verification", error: err.message });
  }
};

// PUT /api/admin/account/password   body: { currentPassword, newPassword }
exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || String(newPassword).length < 8) {
    return res.status(400).json({ message: "Enter your current password and a new one of at least 8 characters" });
  }
  try {
    const user = await User.findById(req.user._id).select("+password");
    if (!user || !(await user.matchPassword(currentPassword))) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }
    user.password = newPassword; // hashed by the model when saved
    await user.save();
    res.json({ message: "Password updated" });
  } catch (err) {
    res.status(500).json({ message: "Could not update the password", error: err.message });
  }
};

exports.jobFilters = jobFilters;