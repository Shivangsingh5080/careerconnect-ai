const Job = require("../models/Job");
const Application = require("../models/Application");
const SavedJob = require("../models/SavedJob");
const { getStudentSkills, computeMatch } = require("./matcher");

// Active, not-yet-applied jobs ranked by match score (highest first).
// Only jobs that share at least one skill with the student are returned.
const buildRecommendations = async (profile, studentId, { minScore = 40, limit = 50 } = {}) => {
  const skills = getStudentSkills(profile);
  if (skills.size === 0) return [];

  const [jobs, applied, saved] = await Promise.all([
    Job.find({ isActive: true, $or: [{ deadline: null }, { deadline: { $gte: new Date() } }] })
      .select("-description -responsibilities -requirements -isSeed -__v")
      .limit(500)
      .lean(),
    Application.find({ student: studentId }).select("job").lean(),
    SavedJob.find({ student: studentId }).select("job").lean(),
  ]);

  const appliedSet = new Set(applied.map((a) => String(a.job)));
  const savedSet = new Set(saved.map((s) => String(s.job)));

  const results = [];
  for (const job of jobs) {
    const id = String(job._id);
    if (appliedSet.has(id)) continue;

    const match = computeMatch(skills, job, profile.preferences || {});
    const hasOverlap = match.matchedSkills.length > 0 || (job.skills || []).length === 0;
    if (!hasOverlap || match.score < minScore) continue;

    results.push({
      ...job,
      matchScore: match.score,
      matchedSkills: match.matchedSkills,
      missingSkills: match.missingSkills,
      isSaved: savedSet.has(id),
    });
  }

  results.sort((a, b) => b.matchScore - a.matchScore);
  return results.slice(0, limit);
};

module.exports = { buildRecommendations };