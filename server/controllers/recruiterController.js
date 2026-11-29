const Application = require("../models/Application");
const Job = require("../models/Job");
const RecruiterProfile = require("../models/RecruiterProfile");
const { jobState } = require("../utils/jobInput");
const { cleanCompanyInput } = require("../utils/recruiterInput");

// Every recruiter has one company profile; make it if it is somehow missing
const getOrCreateCompany = async (user) => {
  let company = await RecruiterProfile.findOne({ user: user._id });
  if (!company) company = await RecruiterProfile.create({ user: user._id, companyName: `${user.name}'s company` });
  return company;
};

const companyResponse = (c) => ({
  companyName: c.companyName,
  website: c.website || "",
  location: c.location || "",
  industry: c.industry || "",
  size: c.size || "",
  about: c.about || "",
  phone: c.phone || "",
});

// GET /api/recruiter/overview
exports.getOverview = async (req, res) => {
  try {
    const company = await getOrCreateCompany(req.user);
    const jobs = await Job.find({ postedBy: req.user._id }).select("title isActive deadline").lean();
    const jobIds = jobs.map((j) => j._id);
    const mine = { job: { $in: jobIds } };

    const [byStatus, perJob, recent] = await Promise.all([
      Application.aggregate([{ $match: mine }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
      Application.aggregate([{ $match: mine }, { $group: { _id: "$job", n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 3 }]),
      Application.find(mine)
        .sort({ createdAt: -1 })
        .limit(5)
        .populate("student", "name")
        .populate("job", "title")
        .select("status createdAt student job")
        .lean(),
    ]);

    const statusCounts = Object.fromEntries(Application.STATUSES.map((s) => [s, 0]));
    byStatus.forEach((row) => (statusCounts[row._id] = row.n));

    const titleById = new Map(jobs.map((j) => [String(j._id), j.title]));
    const states = jobs.map((j) => jobState(j));

    res.json({
      company: { name: company.companyName, complete: Boolean(company.location && company.about) },
      jobs: {
        total: jobs.length,
        open: states.filter((s) => s === "open").length,
        closed: states.filter((s) => s === "closed").length,
        expired: states.filter((s) => s === "expired").length,
      },
      applicants: {
        total: Object.values(statusCounts).reduce((a, b) => a + b, 0),
        new: statusCounts.applied,
        byStatus: statusCounts,
      },
      recent: recent.map((a) => ({
        _id: a._id,
        status: a.status,
        createdAt: a.createdAt,
        studentName: a.student ? a.student.name : "Former student",
        jobTitle: a.job ? a.job.title : "Removed job",
      })),
      topJobs: perJob.map((row) => ({ _id: row._id, title: titleById.get(String(row._id)) || "Job", count: row.n })),
    });
  } catch (err) {
    res.status(500).json({ message: "Could not load overview", error: err.message });
  }
};

// GET /api/recruiter/company
exports.getCompany = async (req, res) => {
  try {
    res.json({ company: companyResponse(await getOrCreateCompany(req.user)) });
  } catch (err) {
    res.status(500).json({ message: "Could not load company profile", error: err.message });
  }
};

// PUT /api/recruiter/company
exports.updateCompany = async (req, res) => {
  const { data, error } = cleanCompanyInput(req.body);
  if (error) return res.status(400).json({ message: error });

  try {
    const company = await getOrCreateCompany(req.user);
    const nameChanged = company.companyName !== data.companyName;
    Object.assign(company, data);
    await company.save();

    // Jobs show the company name, so keep the recruiter's existing jobs in step
    if (nameChanged) await Job.updateMany({ postedBy: req.user._id }, { company: data.companyName });

    res.json({ message: "Company profile saved", company: companyResponse(company) });
  } catch (err) {
    res.status(500).json({ message: "Could not save company profile", error: err.message });
  }
};

// DELETE /api/recruiter/account   (deactivates the account and closes all of its jobs)
exports.deactivateAccount = async (req, res) => {
  try {
    await Job.updateMany({ postedBy: req.user._id }, { isActive: false });
    req.user.isActive = false;
    await req.user.save();
    res.json({ message: "Account deactivated" });
  } catch (err) {
    res.status(500).json({ message: "Could not deactivate account", error: err.message });
  }
};

exports.getOrCreateCompany = getOrCreateCompany;