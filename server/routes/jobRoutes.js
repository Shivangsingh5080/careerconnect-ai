const express = require("express");
const { optionalAuth } = require("../middleware/auth");
const { searchJobs, getJob, getFilterOptions } = require("../controllers/jobController");

const router = express.Router();

// Public: anyone can browse. If a valid token is sent, each job also shows isSaved and applicationStatus.
router.get("/meta/filters", getFilterOptions); // must stay above "/:id"
router.get("/", optionalAuth, searchJobs);
router.get("/:id", optionalAuth, getJob);

module.exports = router;