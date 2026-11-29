const fs = require("fs");
const mongoose = require("mongoose");
const Application = require("../models/Application");
const Job = require("../models/Job");
const StudentProfile = require("../models/StudentProfile");
const { computeMatch, getStudentSkills, isAnalysisCurrent } = require("../utils/matcher");
const { checkStatusChange, cleanNote } = require("../utils/recruiterInput");

const MAX_LOADED = 500; // applicants loaded at once for one recruiter

const matchFor = (profile, job) => {
  const skills = profile ? getStudentSkills(profile) : new Set();
  return computeMatch(skills, job, (profile && profile.preferences) || {});
};

// Loads an application only when it belongs to one of this recruiter's jobs
const findOwnApplication = async (req, populate) => {
  if (!mongoose.isValidObjectId(req.params.id)) return null;
  let query = Application.findById(req.params.id);
  populate.forEach((p) => (query = query.populate(...p)));
  const application = await query;
  if (!application || !application.job || String(application.job.postedBy) !== String(req.user._id)) return null;
  return application;
};

const notFound = (res) => res.status(404).json({ message: "Application not found" });

// GET /api/recruiter/applications?job=&status=&sort=newest|match&page=&limit=
exports.listApplicants = async (req, res) => {
  try {
    const owned = await Job.find({ postedBy: req.user._id }).select("_id").lean();
    let jobIds = owned.map((j) => j._id);

    if (req.query.job) {
      // Use the id object from the database (not the text) so the query matches
      const chosen = jobIds.find((id) => String(id) === String(req.query.job));
      if (!chosen) return res.status(404).json({ message: "Job not found" });
      jobIds = [chosen];
    }

    const scope = { job: { $in: jobIds } };
    const filter = { ...scope };
    if (Application.STATUSES.includes(req.query.status)) filter.status = req.query.status;

    const [applications, grouped] = await Promise.all([
      Application.find(filter)
        .sort({ createdAt: -1 })
        .limit(MAX_LOADED)
        .populate("student", "name email")
        .populate("job", "title location type skills")
        .select("status createdAt student job")
        .lean(),
      Application.aggregate([{ $match: scope }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
    ]);

    const counts = Object.fromEntries(Application.STATUSES.map((s) => [s, 0]));
    grouped.forEach((g) => (counts[g._id] = g.n));

    const profiles = await StudentProfile.find({ user: { $in: applications.map((a) => a.student && a.student._id).filter(Boolean) } })
      .select("user headline location skills extractedSkills preferences resume.path resume.uploadedAt analysis.resumeUploadedAt")
      .lean();
    const profileOf = new Map(profiles.map((p) => [String(p.user), p]));

    let rows = applications.map((a) => {
      const profile = a.student ? profileOf.get(String(a.student._id)) : null;
      const match = a.job ? matchFor(profile, a.job) : { score: 0, matchedSkills: [], missingSkills: [] };
      return {
        _id: a._id,
        status: a.status,
        createdAt: a.createdAt,
        student: a.student
          ? {
              _id: a.student._id,
              name: a.student.name,
              email: a.student.email,
              headline: (profile && profile.headline) || "",
              location: (profile && profile.location) || "",
            }
          : null,
        job: a.job ? { _id: a.job._id, title: a.job.title } : null,
        matchScore: match.score,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
      };
    });

    if (req.query.sort === "match") rows.sort((x, y) => y.matchScore - x.matchScore);

    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const total = rows.length;
    const pages = Math.max(1, Math.ceil(total / limit));
    const page = Math.min(pages, Math.max(1, parseInt(req.query.page, 10) || 1));
    rows = rows.slice((page - 1) * limit, page * limit);

    res.json({ applications: rows, counts, total, page, pages });
  } catch (err) {
    res.status(500).json({ message: "Could not load applicants", error: err.message });
  }
};

// GET /api/recruiter/applications/:id
exports.getApplicant = async (req, res) => {
  try {
    const application = await findOwnApplication(req, [["job"], ["student", "name email"]]);
    if (!application) return notFound(res);

    const job = application.job;
    const student = application.student;
    const profile = student ? await StudentProfile.findOne({ user: student._id }).lean() : null;
    const match = matchFor(profile, job);

    res.json({
      application: {
        _id: application._id,
        status: application.status,
        coverLetter: application.coverLetter || "",
        createdAt: application.createdAt,
        statusHistory: application.statusHistory,
        job: { _id: job._id, title: job.title, skills: job.skills, type: job.type, location: job.location },
        student: student
          ? {
              _id: student._id,
              name: student.name,
              email: student.email,
              phone: (profile && profile.phone) || "",
              location: (profile && profile.location) || "",
              headline: (profile && profile.headline) || "",
              about: (profile && profile.about) || "",
              linkedin: (profile && profile.linkedin) || "",
              github: (profile && profile.github) || "",
              portfolio: (profile && profile.portfolio) || "",
              skills: (profile && profile.skills) || [],
              education: (profile && profile.education) || [],
              resume:
                profile && profile.resume && profile.resume.filename
                  ? { filename: profile.resume.filename, size: profile.resume.size, uploadedAt: profile.resume.uploadedAt }
                  : null,
              resumeScore: profile && isAnalysisCurrent(profile) ? profile.analysis.score : null,
            }
          : null,
        match: { score: match.score, matchedSkills: match.matchedSkills, missingSkills: match.missingSkills },
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Could not load the applicant", error: err.message });
  }
};

// PUT /api/recruiter/applications/:id/status   body: { status, note? }
exports.updateStatus = async (req, res) => {
  try {
    const { note: cleanedNote, error: noteError } = cleanNote(req.body.note);
    if (noteError) return res.status(400).json({ message: noteError });

    const application = await findOwnApplication(req, [["job", "postedBy title"]]);
    if (!application) return notFound(res);

    const problem = checkStatusChange(application.status, req.body.status);
    if (problem) return res.status(400).json({ message: problem });

    application.status = req.body.status;
    application.statusHistory.push({ status: req.body.status, note: cleanedNote });
    await application.save();

    res.json({
      message: "Status updated",
      application: { _id: application._id, status: application.status, statusHistory: application.statusHistory },
    });
  } catch (err) {
    res.status(500).json({ message: "Could not update the status", error: err.message });
  }
};

// GET /api/recruiter/applications/:id/resume   (the applicant's current resume)
exports.downloadResume = async (req, res) => {
  try {
    const application = await findOwnApplication(req, [["job", "postedBy"]]);
    if (!application) return notFound(res);

    const profile = await StudentProfile.findOne({ user: application.student });
    const resume = profile && profile.resume;
    if (!resume || !resume.path || !fs.existsSync(resume.path)) {
      return res.status(404).json({ message: "This applicant's resume is not available" });
    }
    res.download(resume.path, resume.filename);
  } catch (err) {
    res.status(500).json({ message: "Could not download the resume", error: err.message });
  }
};