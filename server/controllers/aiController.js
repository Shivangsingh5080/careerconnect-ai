const StudentProfile = require("../models/StudentProfile");
const { analyzeResume } = require("../utils/analyzer");
const { isAnalysisCurrent, getStudentSkills } = require("../utils/matcher");
const { buildRecommendations } = require("../utils/recommend");

const MAX_SKILLS = 50;

// POST /api/ai/resume/analyze   (analyzes the resume that is currently uploaded)
exports.analyzeResume = async (req, res) => {
  try {
    // resume.text is hidden by default, so ask for it explicitly
    const profile = await StudentProfile.findOne({ user: req.user._id }).select("+resume.text");
    if (!profile || !profile.resume || !profile.resume.path) {
      return res.status(400).json({ message: "Please upload your resume first" });
    }

    const text = profile.resume.text;
    if (!text || text.trim().length < 50) {
      return res.status(400).json({
        message: "We could not read enough text from your resume. Upload a text-based PDF or DOCX, not a scanned image.",
      });
    }

    const result = analyzeResume(text);

    profile.extractedSkills = result.skills.map((s) => s.name);
    profile.analysis = {
      ...result,
      analyzedAt: new Date(),
      resumeUploadedAt: profile.resume.uploadedAt,
      resumeFilename: profile.resume.filename,
    };
    await profile.save();

    res.json({ analysis: profile.analysis, current: true });
  } catch (err) {
    res.status(500).json({ message: "Could not analyze resume", error: err.message });
  }
};

// GET /api/ai/resume/analysis   (last saved analysis, if any)
exports.getAnalysis = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile || !profile.analysis) return res.json({ analysis: null });

    // current = false means a newer resume was uploaded after this analysis
    res.json({ analysis: profile.analysis, current: isAnalysisCurrent(profile) });
  } catch (err) {
    res.status(500).json({ message: "Could not load analysis", error: err.message });
  }
};

// POST /api/ai/resume/add-skills   body: { skills?: [...] }  (default: all skills found in the resume)
exports.addExtractedSkills = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile || !isAnalysisCurrent(profile)) {
      return res.status(400).json({ message: "Analyze your current resume first" });
    }

    const requested = Array.isArray(req.body.skills)
      ? req.body.skills.map((s) => String(s).trim().toLowerCase())
      : profile.extractedSkills;

    // Only skills that were really found in the resume can be added this way
    const allowed = requested.filter((s) => profile.extractedSkills.includes(s));
    const added = allowed.filter((s) => !profile.skills.includes(s));
    const merged = Array.from(new Set([...profile.skills, ...allowed]));

    if (merged.length > MAX_SKILLS) {
      return res.status(400).json({ message: `You can have up to ${MAX_SKILLS} skills in your profile` });
    }

    profile.skills = merged;
    await profile.save();

    res.json({ message: `${added.length} skills added to your profile`, added, skills: profile.skills, profileCompletion: profile.profileCompletion });
  } catch (err) {
    res.status(500).json({ message: "Could not add skills", error: err.message });
  }
};

// GET /api/ai/recommendations?limit=10&minScore=40
exports.getRecommendations = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user._id });
    const skills = profile ? getStudentSkills(profile) : new Set();

    if (skills.size === 0) {
      return res.json({
        jobs: [],
        total: 0,
        needsSkills: true,
        message: "Add skills to your profile or analyze your resume to get recommendations",
      });
    }

    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const minScore = Math.min(Math.max(parseInt(req.query.minScore, 10) || 40, 0), 100);

    const recs = await buildRecommendations(profile, req.user._id, { minScore });
    res.json({ jobs: recs.slice(0, limit), total: recs.length, basedOnSkills: Array.from(skills).sort() });
  } catch (err) {
    res.status(500).json({ message: "Could not load recommendations", error: err.message });
  }
};