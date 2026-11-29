const fs = require("fs");
const StudentProfile = require("../models/StudentProfile");
const { extractText } = require("../utils/extractText");

const removeFile = (filePath) => {
  if (filePath) fs.unlink(filePath, () => {});
};

const getOrCreateProfile = async (userId) => {
  let profile = await StudentProfile.findOne({ user: userId });
  if (!profile) profile = await StudentProfile.create({ user: userId });
  return profile;
};

const resumeInfo = (resume) => ({
  filename: resume.filename,
  size: resume.size,
  mimetype: resume.mimetype,
  uploadedAt: resume.uploadedAt,
});

// POST /api/student/resume   (form-data, file field name: "resume")
exports.uploadResume = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "Please attach a PDF or DOCX file in the 'resume' field" });
  }

  try {
    // Extraction failing must not block the upload itself
    let text = "";
    let extractError = "";
    try {
      text = await extractText(req.file.path, req.file.mimetype);
    } catch (e) {
      extractError = e.message;
      console.error("Resume text extraction failed:", e.message);
    }

    const profile = await getOrCreateProfile(req.user._id);
    const oldPath = profile.resume && profile.resume.path;

    profile.resume = {
      filename: req.file.originalname,
      path: req.file.path,
      size: req.file.size,
      mimetype: req.file.mimetype,
      text,
      uploadedAt: new Date(),
    };
    await profile.save();

    if (oldPath && oldPath !== req.file.path) removeFile(oldPath);

    res.status(201).json({
      message: "Resume uploaded",
      resume: resumeInfo(profile.resume),
      textExtracted: text.length > 0,
      warning:
      text.length === 0
        ? `We could not read any text from this file. If it is a scanned image, upload a text-based PDF or DOCX so the AI analyzer can read it.${extractError ? ` (Reader error: ${extractError})` : ""}`
        : undefined,
      profileCompletion: profile.profileCompletion,
    });
  } catch (err) {
    removeFile(req.file.path);
    res.status(500).json({ message: "Could not upload resume", error: err.message });
  }
};

// GET /api/student/resume   (metadata only)
exports.getResume = async (req, res) => {
  try {
    const profile = await getOrCreateProfile(req.user._id);
    if (!profile.resume || !profile.resume.path) {
      return res.json({ resume: null });
    }
    res.json({ resume: resumeInfo(profile.resume) });
  } catch (err) {
    res.status(500).json({ message: "Could not load resume", error: err.message });
  }
};

// GET /api/student/resume/download   (only the owner can download)
exports.downloadResume = async (req, res) => {
  try {
    const profile = await getOrCreateProfile(req.user._id);
    const resume = profile.resume;
    if (!resume || !resume.path || !fs.existsSync(resume.path)) {
      return res.status(404).json({ message: "No resume found" });
    }
    res.download(resume.path, resume.filename);
  } catch (err) {
    res.status(500).json({ message: "Could not download resume", error: err.message });
  }
};

// DELETE /api/student/resume
exports.deleteResume = async (req, res) => {
  try {
    const profile = await getOrCreateProfile(req.user._id);
    if (!profile.resume || !profile.resume.path) {
      return res.status(404).json({ message: "No resume to delete" });
    }

    removeFile(profile.resume.path);
    ["filename", "path", "size", "mimetype", "text", "uploadedAt"].forEach((f) => {
      profile.resume[f] = undefined;
    });
    await profile.save();

    res.json({ message: "Resume deleted", profileCompletion: profile.profileCompletion });
  } catch (err) {
    res.status(500).json({ message: "Could not delete resume", error: err.message });
  }
};