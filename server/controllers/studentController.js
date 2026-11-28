const { validationResult } = require("express-validator");
const User = require("../models/User");
const StudentProfile = require("../models/StudentProfile");
const Application = require("../models/Application");
const SavedJob = require("../models/SavedJob");
const { buildRecommendations } = require("../utils/recommend");
const PERSONAL_FIELDS = ["phone", "location", "headline", "about", "linkedin", "github", "portfolio"];
const MAX_SKILLS = 50;

// Fetch (or lazily create) the profile of the logged-in student
const getOrCreateProfile = async (userId) => {
  let profile = await StudentProfile.findOne({ user: userId });
  if (!profile) profile = await StudentProfile.create({ user: userId });
  return profile;
};

const validationFailed = (req, res) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return false;
  res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
  return true;
};

const cleanSkill = (s) => String(s).trim().toLowerCase().slice(0, 40);

/* ---------------------------- Overview ---------------------------- */

// GET /api/student/overview
exports.getOverview = async (req, res) => {
  try {
    const profile = await getOrCreateProfile(req.user._id);
    const me = req.user._id;

    const [applications, savedJobs, shortlisted, recentApplications, recommended] = await Promise.all([
      Application.countDocuments({ student: me }),
      SavedJob.countDocuments({ student: me }),
      Application.countDocuments({ student: me, status: "shortlisted" }),
      Application.find({ student: me })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate("job", "title company location type")
        .select("status createdAt job")
        .lean(),
      buildRecommendations(profile, me, { minScore: 50 }),
    ]);

    res.json({
      name: req.user.name,
      profileCompletion: profile.profileCompletion,
      skillsCount: profile.skills.length,
      educationCount: profile.education.length,
      resumeUploaded: Boolean(profile.resume && profile.resume.path),
      // recommendedJobs is filled in by Step 6 (AI recommendations)
      stats: { applications, savedJobs, recommendedJobs: recommended.length, shortlisted },
    });
  } catch (err) {
    res.status(500).json({ message: "Could not load overview", error: err.message });
  }
};

/* ----------------------------- Profile ---------------------------- */

// GET /api/student/profile
// Never send the server file path of the resume to the browser
const publicProfile = (profile) => {
  const obj = profile.toObject ? profile.toObject() : { ...profile };
  if (obj.resume) delete obj.resume.path;
  return obj;
};
exports.getProfile = async (req, res) => {
  try {
    const profile = await getOrCreateProfile(req.user._id);
    res.json({
      user: { id: req.user._id, name: req.user.name, email: req.user.email },
      profile: publicProfile(profile),
    });
  } catch (err) {
    res.status(500).json({ message: "Could not load profile", error: err.message });
  }
};

// PUT /api/student/profile  (personal information)
exports.updateProfile = async (req, res) => {
  if (validationFailed(req, res)) return;
  try {
    const profile = await getOrCreateProfile(req.user._id);

    PERSONAL_FIELDS.forEach((field) => {
      if (req.body[field] !== undefined) profile[field] = req.body[field];
    });

    // Name lives on the User document
    if (req.body.name !== undefined && req.body.name.trim()) {
      req.user.name = req.body.name.trim();
      await req.user.save();
    }

    await profile.save();
    res.json({ message: "Profile updated", profile: publicProfile(profile) });
  } catch (err) {
    res.status(500).json({ message: "Could not update profile", error: err.message });
  }
};

/* ------------------------------ Skills ---------------------------- */

// POST /api/student/skills   body: { skills: ["react", "node"] } or { skill: "react" }
exports.addSkills = async (req, res) => {
  try {
    const incoming = Array.isArray(req.body.skills)
      ? req.body.skills
      : req.body.skill
      ? [req.body.skill]
      : [];

    const cleaned = incoming.map(cleanSkill).filter(Boolean);
    if (cleaned.length === 0) {
      return res.status(400).json({ message: "Provide at least one skill" });
    }

    const profile = await getOrCreateProfile(req.user._id);
    const merged = Array.from(new Set([...profile.skills, ...cleaned]));
    if (merged.length > MAX_SKILLS) {
      return res.status(400).json({ message: `You can add up to ${MAX_SKILLS} skills` });
    }

    profile.skills = merged;
    await profile.save();
    res.json({ message: "Skills updated", skills: profile.skills, profileCompletion: profile.profileCompletion });
  } catch (err) {
    res.status(500).json({ message: "Could not add skills", error: err.message });
  }
};

// DELETE /api/student/skills/:skill
exports.removeSkill = async (req, res) => {
  try {
    const target = cleanSkill(decodeURIComponent(req.params.skill));
    const profile = await getOrCreateProfile(req.user._id);
    profile.skills = profile.skills.filter((s) => s !== target);
    await profile.save();
    res.json({ message: "Skill removed", skills: profile.skills, profileCompletion: profile.profileCompletion });
  } catch (err) {
    res.status(500).json({ message: "Could not remove skill", error: err.message });
  }
};

/* ---------------------------- Education --------------------------- */

// POST /api/student/education
exports.addEducation = async (req, res) => {
  if (validationFailed(req, res)) return;
  try {
    const profile = await getOrCreateProfile(req.user._id);
    const { institution, degree, fieldOfStudy, startYear, endYear, grade } = req.body;
    profile.education.push({ institution, degree, fieldOfStudy, startYear, endYear, grade });
    await profile.save();
    res.status(201).json({ message: "Education added", education: profile.education, profileCompletion: profile.profileCompletion });
  } catch (err) {
    res.status(500).json({ message: "Could not add education", error: err.message });
  }
};

// PUT /api/student/education/:eduId
exports.updateEducation = async (req, res) => {
  if (validationFailed(req, res)) return;
  try {
    const profile = await getOrCreateProfile(req.user._id);
    const edu = profile.education.id(req.params.eduId);
    if (!edu) return res.status(404).json({ message: "Education entry not found" });

    ["institution", "degree", "fieldOfStudy", "startYear", "endYear", "grade"].forEach((f) => {
      if (req.body[f] !== undefined) edu[f] = req.body[f];
    });

    await profile.save();
    res.json({ message: "Education updated", education: profile.education });
  } catch (err) {
    res.status(500).json({ message: "Could not update education", error: err.message });
  }
};

// DELETE /api/student/education/:eduId
exports.deleteEducation = async (req, res) => {
  try {
    const profile = await getOrCreateProfile(req.user._id);
    const edu = profile.education.id(req.params.eduId);
    if (!edu) return res.status(404).json({ message: "Education entry not found" });

    edu.deleteOne();
    await profile.save();
    res.json({ message: "Education removed", education: profile.education, profileCompletion: profile.profileCompletion });
  } catch (err) {
    res.status(500).json({ message: "Could not remove education", error: err.message });
  }
};

/* --------------------------- Preferences -------------------------- */

// PUT /api/student/preferences   body: { jobTypes: [...], preferredLocations: [...] }
exports.updatePreferences = async (req, res) => {
  try {
    const profile = await getOrCreateProfile(req.user._id);
    const { jobTypes, preferredLocations } = req.body;

    if (Array.isArray(jobTypes)) profile.preferences.jobTypes = jobTypes;
    if (Array.isArray(preferredLocations)) {
      profile.preferences.preferredLocations = preferredLocations.map((l) => String(l).trim()).filter(Boolean);
    }

    await profile.save();
    res.json({ message: "Preferences updated", preferences: profile.preferences });
  } catch (err) {
    res.status(400).json({ message: "Could not update preferences", error: err.message });
  }
};

/* ------------------------ Settings (account) ---------------------- */

// PUT /api/student/account/password   body: { currentPassword, newPassword }
exports.changePassword = async (req, res) => {
  if (validationFailed(req, res)) return;
  try {
    const user = await User.findById(req.user._id).select("+password");
    const { currentPassword, newPassword } = req.body;

    if (!(await user.matchPassword(currentPassword))) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    user.password = newPassword; // hashed by the pre-save hook
    await user.save();
    res.json({ message: "Password changed successfully" });
  } catch (err) {
    res.status(500).json({ message: "Could not change password", error: err.message });
  }
};

// DELETE /api/student/account   (deactivates the account; data is kept)
exports.deactivateAccount = async (req, res) => {
  try {
    req.user.isActive = false;
    await req.user.save();
    res.json({ message: "Account deactivated" });
  } catch (err) {
    res.status(500).json({ message: "Could not deactivate account", error: err.message });
  }
};