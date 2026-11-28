const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const c = require("../controllers/aiController");

const router = express.Router();

router.use(protect, authorize("student"));

router.post("/resume/analyze", c.analyzeResume);
router.get("/resume/analysis", c.getAnalysis);
router.post("/resume/add-skills", c.addExtractedSkills);
router.get("/recommendations", c.getRecommendations);

module.exports = router;